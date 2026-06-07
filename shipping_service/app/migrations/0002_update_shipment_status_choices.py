from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('app', '0001_initial'),
    ]

    operations = [
        migrations.RunSQL(
            sql="UPDATE app_shipment SET status = 'PREPARING' WHERE status = 'PENDING'",
            reverse_sql="UPDATE app_shipment SET status = 'PENDING' WHERE status = 'PREPARING'",
        ),
        migrations.RunSQL(
            sql="UPDATE app_shipment SET status = 'SHIPPING' WHERE status = 'SHIPPED'",
            reverse_sql="UPDATE app_shipment SET status = 'SHIPPED' WHERE status = 'SHIPPING'",
        ),
        migrations.AlterField(
            model_name='shipment',
            name='status',
            field=models.CharField(
                choices=[
                    ('PREPARING', 'Preparing'),
                    ('SHIPPING', 'Shipping'),
                    ('DELIVERED', 'Delivered'),
                    ('FAILED', 'Failed'),
                ],
                default='PREPARING',
                max_length=20,
            ),
        ),
    ]
