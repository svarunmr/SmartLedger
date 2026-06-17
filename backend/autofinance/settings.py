from datetime import timedelta
from pathlib import Path
import logging
import environ
import dj_database_url
import os
from dotenv import load_dotenv

# =========================================
# BASE DIRECTORY
# =========================================

BASE_DIR = Path(__file__).resolve().parent.parent
logger = logging.getLogger(__name__)

# =========================================
# ENVIRONMENT
# =========================================

env = environ.Env(
    DEBUG=(bool, True)
)

load_dotenv(os.path.join(BASE_DIR, ".env"))

environ.Env.read_env(
    os.path.join(BASE_DIR, ".env")
)

# =========================================
# SECURITY
# =========================================

SECRET_KEY = env(
    "SECRET_KEY",
    default="django-insecure-local-dev-key"
)

DEBUG = env.bool(
    "DEBUG",
    default=True
)

ALLOWED_HOSTS = [

    "127.0.0.1",

    "localhost",
]

# Gemini is optional. Missing values must not prevent local startup; AI
# features return deterministic fallbacks through core.services.gemini_client.
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()

GEMINI_MODEL = (
    os.getenv("GEMINI_MODEL", "gemini-2.5-flash").strip()
    or "gemini-2.5-flash"
)

logger.info(
    "Gemini configured: %s",
    "yes" if GEMINI_API_KEY else "no"
)

# =========================================
# INSTALLED APPS
# =========================================

INSTALLED_APPS = [

    # Django Apps
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",

    # Third Party Apps
    "corsheaders",
    "rest_framework",
    "rest_framework_simplejwt",
    "djoser",
    "django_filters",

    # Local Apps
    "core",
]

# =========================================
# MIDDLEWARE
# =========================================

MIDDLEWARE = [

    "corsheaders.middleware.CorsMiddleware",

    "django.middleware.security.SecurityMiddleware",

    "django.contrib.sessions.middleware.SessionMiddleware",

    "django.middleware.common.CommonMiddleware",

    "django.middleware.csrf.CsrfViewMiddleware",

    "django.contrib.auth.middleware.AuthenticationMiddleware",

    "django.contrib.messages.middleware.MessageMiddleware",

    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

# =========================================
# ROOT URLS
# =========================================

ROOT_URLCONF = "autofinance.urls"

# =========================================
# TEMPLATES
# =========================================

TEMPLATES = [
    {
        "BACKEND":
        "django.template.backends.django.DjangoTemplates",

        "DIRS": [],

        "APP_DIRS": True,

        "OPTIONS": {
            "context_processors": [

                "django.template.context_processors.request",

                "django.contrib.auth.context_processors.auth",

                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

# =========================================
# WSGI
# =========================================

WSGI_APPLICATION = "autofinance.wsgi.application"

# =========================================
# DATABASE
# =========================================

DATABASES = {

    "default": dj_database_url.config(

        default=env(

            "DATABASE_URL",

            default=f"sqlite:///{BASE_DIR / 'db.sqlite3'}"
        )
    )
}

# =========================================
# PASSWORD VALIDATORS
# =========================================

AUTH_PASSWORD_VALIDATORS = [

    {
        "NAME":
        "django.contrib.auth.password_validation.UserAttributeSimilarityValidator",
    },

    {
        "NAME":
        "django.contrib.auth.password_validation.MinimumLengthValidator",
    },

    {
        "NAME":
        "django.contrib.auth.password_validation.CommonPasswordValidator",
    },

    {
        "NAME":
        "django.contrib.auth.password_validation.NumericPasswordValidator",
    },
]

# =========================================
# INTERNATIONALIZATION
# =========================================

LANGUAGE_CODE = "en-us"

TIME_ZONE = "UTC"

USE_I18N = True

USE_TZ = True

# =========================================
# STATIC FILES
# =========================================

STATIC_URL = "static/"

# =========================================
# MEDIA FILES
# =========================================

MEDIA_URL = "/media/"

MEDIA_ROOT = BASE_DIR / "media"

# =========================================
# DEFAULT PRIMARY KEY
# =========================================

DEFAULT_AUTO_FIELD = (
    "django.db.models.BigAutoField"
)

# =========================================
# REST FRAMEWORK
# =========================================

REST_FRAMEWORK = {

    "DEFAULT_AUTHENTICATION_CLASSES": (

        "rest_framework_simplejwt.authentication.JWTAuthentication",
    ),

    "DEFAULT_PERMISSION_CLASSES": (

        "rest_framework.permissions.IsAuthenticated",
    ),

    "DEFAULT_FILTER_BACKENDS": (

        "django_filters.rest_framework.DjangoFilterBackend",
    ),

    "COERCE_DECIMAL_TO_STRING": False,
}

# =========================================
# SIMPLE JWT
# =========================================

SIMPLE_JWT = {

    "AUTH_HEADER_TYPES": (
        "Bearer",
    ),

    "ACCESS_TOKEN_LIFETIME":
        timedelta(days=7),

    "REFRESH_TOKEN_LIFETIME":
        timedelta(days=30),
}

# =========================================
# DJOSER
# =========================================

DJOSER = {

    "SERIALIZERS": {

        "user_create":
        "core.serializers.CustomUserCreateSerializer",

        "current_user":
        "core.serializers.UserViewSerializer",
    },

    "SET_PASSWORD_RETYPE": True,
}

# =========================================
# CORS
# =========================================

CORS_ALLOWED_ORIGINS = [

    "http://localhost:5173",

    "http://127.0.0.1:5173",

    "http://localhost:5174",

    "http://127.0.0.1:5174",
]

CORS_ALLOW_CREDENTIALS = True
