"""Logins and gym signup (with business checks and duplicate-trial detection)."""
import re
import secrets
import unicodedata
from datetime import timedelta

from django.contrib.auth.hashers import check_password, make_password
from django.db import IntegrityError, transaction

from ..http import ApiError
from ..models import AuthUser, Gym, Profile, utcnow
from . import alerts, platform

DUMMY_HASH = make_password("torq-timing-equaliser")


def authenticate(email: str, password: str, ip: str = "") -> AuthUser | None:
    user = AuthUser.objects.filter(email=(email or "").strip().lower()).first()
    if not user:
        check_password(password or "", DUMMY_HASH)  # same timing whether or not the email exists
        return None

    def upgrade(raw):  # bcrypt (from Supabase) -> PBKDF2 on first good login
        AuthUser.objects.filter(id=user.id).update(password_hash=make_password(raw), updated_at=utcnow())

    if not check_password(password or "", user.password_hash, setter=upgrade):
        return None
    AuthUser.objects.filter(id=user.id).update(last_login_at=utcnow(), last_login_ip=(ip or None))
    return user


def validate_password(pw: str) -> None:
    if len(pw or "") < 8:
        raise ApiError(400, "Password must be at least 8 characters.", {"password": ["At least 8 characters."]})


def create_login(email: str, password: str) -> AuthUser:
    validate_password(password)
    try:
        with transaction.atomic():
            return AuthUser.objects.create(email=email.strip().lower(), password_hash=make_password(password))
    except IntegrityError:
        raise ApiError(409, "This email already has an UnQuyt login (maybe at another gym). Use a different email.", code="email_taken")


def set_password(user: AuthUser, password: str, sign_out_everywhere: bool = True) -> AuthUser:
    validate_password(password)
    user.password_hash = make_password(password)
    if sign_out_everywhere:
        user.token_version += 1
    user.updated_at = utcnow()
    user.save(update_fields=["password_hash", "token_version", "updated_at"])
    return user


def temporary_password() -> str:
    letters = "abcdefghjkmnpqrstuvwxyz"
    return f"unquyt-{secrets.randbelow(9000) + 1000}-{secrets.choice(letters)}{secrets.choice(letters)}"


def slugify(s: str) -> str:
    s = unicodedata.normalize("NFKD", s.lower())
    s = re.sub(r"[^a-z0-9\s-]", "", s).strip()
    return re.sub(r"[\s-]+", "-", s)[:40].rstrip("-")


def unique_slug(name: str) -> str:
    base = slugify(name) or "gym"
    slug = base
    for _ in range(6):
        if not Gym.objects.filter(slug=slug).exists():
            return slug
        slug = f"{base}-{secrets.token_hex(2)}"
    return f"{base}-{secrets.token_hex(4)}"


def register_gym(data: dict, ip: str) -> tuple[AuthUser, Gym, str | None]:
    """Creates the gym, its owner login and profile, and starts the free trial.

    Only the basics are checked (names, email, password). Address, pincode,
    phone and GSTIN are optional and stored as entered.
    """
    f = {k: (str(data.get(k) or "").strip()) for k in ("gymName", "city", "address", "pincode", "fullName", "phone", "email", "password", "gstin", "ref")}
    errors = {}
    if len(f["gymName"]) < 2:
        errors["gymName"] = ["Gym name is too short."]
    if len(f["fullName"]) < 2:
        errors["fullName"] = ["Please enter your name."]
    if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", f["email"]):
        errors["email"] = ["Enter a valid email."]
    if len(f["password"]) < 8:
        errors["password"] = ["Password must be at least 8 characters."]
    if errors:
        raise ApiError(400, "Please fix the highlighted fields.", errors)

    email = f["email"].lower()
    if AuthUser.objects.filter(email=email).exists():
        raise ApiError(409, "An account with this email already exists. Please log in.", {"email": ["Already registered."]})

    cfg = platform.get("signup")
    referrer = Gym.objects.filter(slug=f["ref"], is_demo=False).first() if f["ref"] else None
    trial_days = int(cfg.get("referredTrialDays", 30) if referrer else cfg.get("trialDays", 14))
    now = utcnow()

    with transaction.atomic():
        user = create_login(email, f["password"])
        gym = Gym.objects.create(
            name=f["gymName"][:80], slug=unique_slug(f"{f['gymName']} {f['city']}".strip()), city=f["city"][:60] or None,
            address=f["address"][:200] or None, phone=f["phone"][:20] or None, pincode=f["pincode"][:10] or None,
            gstin=f["gstin"].upper()[:15] or None,
            trial_ends_at=now + timedelta(days=trial_days),
            referred_by_id=referrer.id if referrer else None,
        )
        Profile.objects.create(user_id=user.id, gym_id=gym.id, role="OWNER", full_name=f["fullName"][:80], email=email, phone=f["phone"][:20] or None)

    alerts.raise_alert(f"signup:{gym.id}", "signup", f"New gym signed up: {gym.name}",
                       f"{gym.city or ''}. Owner: {f['fullName']} ({email}{', ' + f['phone'] if f['phone'] else ''}).", "info", gym.id)
    return user, gym, None
