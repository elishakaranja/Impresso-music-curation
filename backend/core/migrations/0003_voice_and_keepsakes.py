from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ("core", "0002_rooms"),
    ]

    operations = [
        migrations.AlterField(
            model_name="journalentry",
            name="content",
            field=models.TextField(blank=True),
        ),
        migrations.AddField(
            model_name="journalentry",
            name="audio",
            field=models.FileField(blank=True, upload_to="voice/%Y/%m/"),
        ),
        migrations.AddField(
            model_name="journalentry",
            name="duration_s",
            field=models.PositiveIntegerField(blank=True, null=True),
        ),
        migrations.CreateModel(
            name="Keepsake",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("entry", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="keepsakes", to="core.journalentry")),
                ("user", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="keepsakes", to=settings.AUTH_USER_MODEL)),
            ],
            options={
                "ordering": ["-created_at"],
            },
        ),
        migrations.AddConstraint(
            model_name="keepsake",
            constraint=models.UniqueConstraint(fields=("user", "entry"), name="uniq_keepsake"),
        ),
    ]
