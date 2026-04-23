import { Module } from '@nestjs/common'
import { PrismaModule } from '@/prisma/prisma.module'
import { AuthModule } from '@/auth/auth.module'
import { LocationModule } from '@/location/location.module'
import { BookingModule } from '@/booking/booking.module'
import { UserModule } from '@/user/user.module'

@Module({
  imports: [PrismaModule, AuthModule, LocationModule, BookingModule, UserModule],
})
export class AppModule {}
