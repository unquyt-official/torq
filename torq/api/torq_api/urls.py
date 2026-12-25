import os
from django.http import JsonResponse
from django.urls import path

from core.views import auth, cron, gyms, superadmin as sa


def health(_request):
    """Liveness plus which settings are present (never their values)."""
    from django.conf import settings as s

    config = {
        "database": bool(s.DATABASES.get("default", {}).get("NAME")),
        # 6543 = Supabase transaction pooler (right for Vercel); 5432 = small session pool
        "databasePort": str(s.DATABASES.get("default", {}).get("PORT") or ""),
        "authSecret": bool(s.AUTH_JWT_SECRET),
        "internalKey": bool(s.INTERNAL_API_KEY),
        "djangoSecret": bool(os.environ.get("DJANGO_SECRET_KEY")),
        "cronSecret": bool(os.environ.get("CRON_SECRET")),
        "ai": any(os.environ.get(k) for k in ("GEMINI_API_KEY", "ANTHROPIC_API_KEY", "OPENAI_API_KEY")),
        "razorpay": bool(os.environ.get("RAZORPAY_KEY_ID") and os.environ.get("RAZORPAY_KEY_SECRET")),
        "email": bool(s.EMAIL_HOST or os.environ.get("RESEND_API_KEY")),
    }
    return JsonResponse({"ok": True, "service": "unquyt-api", "config": config})


urlpatterns = [
    path("", health),
    path("health", health),
    # sessions
    path("v1/auth/login", auth.login),
    path("v1/auth/register-gym", auth.register_gym),
    path("v1/auth/me", auth.me),
    path("v1/auth/change-password", auth.change_password),
    path("v1/auth/logout-all", auth.logout_all),
    path("v1/validate/pincode", auth.pincode),
    path("v1/validate/gstin", auth.gstin),
    # internal (Next.js server only)
    path("v1/internal/logins", auth.internal_create_login),
    path("v1/internal/logins/<uuid:user_id>", auth.internal_login),
    path("v1/internal/demo-session", auth.internal_demo_session),
    # gyms, usage, AI, billing
    path("v1/gyms/<uuid:gym_id>/entitlements", gyms.entitlements),
    path("v1/gyms/<uuid:gym_id>/member-limit", gyms.member_limit),
    path("v1/gyms/<uuid:gym_id>/members-changed", gyms.members_changed),
    path("v1/ai/complete", gyms.ai_complete),
    path("v1/billing/subscribe", gyms.subscribe),
    path("v1/billing/cancel", gyms.cancel),
    path("v1/billing/charges", gyms.my_charges),
    path("v1/razorpay/webhook", gyms.razorpay_webhook),
    path("v1/cron/daily", cron.daily),
    # superadmin
    path("v1/superadmin/overview", sa.overview),
    path("v1/superadmin/gyms", sa.gyms),
    path("v1/superadmin/gyms/<uuid:gym_id>", sa.gym_detail),
    path("v1/superadmin/gyms/<uuid:gym_id>/charges", sa.gym_charge),
    path("v1/superadmin/charges/<uuid:charge_id>", sa.charge_action),
    path("v1/superadmin/profiles/<uuid:profile_id>", sa.profile_limits),
    path("v1/superadmin/profiles/<uuid:profile_id>/reset-password", sa.reset_password),
    path("v1/superadmin/settings", sa.settings_view),
    path("v1/superadmin/ai-test", sa.ai_test),
    path("v1/superadmin/alerts", sa.alerts_view),
]


def not_found(request, exception=None):
    return JsonResponse({"ok": False, "error": "Not found", "path": request.path}, status=404)


handler404 = not_found
