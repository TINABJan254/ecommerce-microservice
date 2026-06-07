from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('app', '0001_initial'),
    ]

    operations = [
        migrations.RunSQL(
            sql="UPDATE app_order SET status = 'COMPLETED' WHERE status = 'SHIPPED'",
            reverse_sql="UPDATE app_order SET status = 'SHIPPED' WHERE status = 'COMPLETED'",
        ),
        migrations.AlterField(
            model_name='order',
            name='status',
            field=models.CharField(
                choices=[
                    ('PENDING', 'Pending'),
                    ('PAID', 'Paid'),
                    ('COMPLETED', 'Completed'),
                    ('CANCELED', 'Canceled'),
                ],
                default='PENDING',
                max_length=20,
            ),
        ),
    ]
