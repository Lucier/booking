import { Module } from '@nestjs/common'
import { BookingController } from './booking.controller'
import { BookingService } from './booking.service'
import { BookingRepository } from './booking.repository'
import { AuthModule } from '@/auth/auth.module'
import { LocationModule } from '@/location/location.module'

@Module({
  imports: [AuthModule, LocationModule],
  controllers: [BookingController],
  providers: [BookingService, BookingRepository],
  exports: [BookingService],
})
export class BookingModule {}
