import { Module } from '@nestjs/common'
import { LocationController } from './location.controller'
import { LocationService } from './location.service'
import { LocationRepository } from './location.repository'
import { AuthModule } from '@/auth/auth.module'

@Module({
  imports: [AuthModule],
  controllers: [LocationController],
  providers: [LocationService, LocationRepository],
  exports: [LocationService, LocationRepository],
})
export class LocationModule {}
