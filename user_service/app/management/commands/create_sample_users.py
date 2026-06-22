from django.core.management.base import BaseCommand
from app.models import User, Role


class Command(BaseCommand):
    help = 'Create sample users (admin, staff, customer) for testing'

    def handle(self, *args, **options):
        # Sample users data
        sample_users = [
            {
                'username': 'admin',
                'email': 'admin@example.com',
                'password': '123456',
                'role': Role.ADMIN,
                'full_name': 'Admin User',
                'phone_number': '0901234567',
                'address': 'Hanoi, Vietnam',
            },
            {
                'username': 'staff',
                'email': 'staff@example.com',
                'password': '123456',
                'role': Role.STAFF,
                'full_name': 'Staff User',
                'phone_number': '0901234568',
                'address': 'HCMC, Vietnam',
            },
            {
                'username': 'customer',
                'email': 'customer@example.com',
                'password': '123456',
                'role': Role.CUSTOMER,
                'full_name': 'Customer User',
                'phone_number': '0901234569',
                'address': 'Da Nang, Vietnam',
            },
        ]

        created_count = 0
        for user_data in sample_users:
            username = user_data['username']
            
            # Check if user already exists
            if User.objects.filter(username=username).exists():
                self.stdout.write(
                    self.style.WARNING(f'User "{username}" already exists, skipping...')
                )
                continue

            # Create user
            user = User.objects.create_user(
                username=user_data['username'],
                email=user_data['email'],
                password=user_data['password'],
                role=user_data['role'],
                full_name=user_data['full_name'],
                phone_number=user_data['phone_number'],
                address=user_data['address'],
            )
            
            # If admin or staff, mark them as staff for Django admin access
            if user_data['role'] in [Role.ADMIN, Role.STAFF]:
                user.is_staff = True
                user.save()

            created_count += 1
            self.stdout.write(
                self.style.SUCCESS(f'✓ Created user "{username}" ({user_data["role"]})')
            )

        if created_count > 0:
            self.stdout.write(
                self.style.SUCCESS(f'\n✓ Successfully created {created_count} sample users')
            )
            self.stdout.write(
                self.style.SUCCESS('\nSample credentials:')
            )
            self.stdout.write('  - Admin: username=admin, password=123456')
            self.stdout.write('  - Staff: username=staff, password=123456')
            self.stdout.write('  - Customer: username=customer, password=123456')
        else:
            self.stdout.write(
                self.style.WARNING('All sample users already exist.')
            )
