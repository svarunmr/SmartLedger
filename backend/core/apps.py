from django.apps import AppConfig
import logging


class CoreConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'core'

    def ready(self):
        from django.conf import settings

        logging.getLogger(__name__).info(
            "Gemini configured: %s",
            "yes" if getattr(settings, "GEMINI_API_KEY", "") else "no"
        )
