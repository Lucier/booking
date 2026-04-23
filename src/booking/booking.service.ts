import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { BookingRepository } from './booking.repository'
import { CreateBookingDto } from './dto/create-booking.dto'
import { LocationRepository } from '@/location/location.repository'

@Injectable()
export class BookingService {
  constructor(
    private bookingRepository: BookingRepository,
    private locationRepository: LocationRepository,
  ) {}

  async create(userId: string, dto: CreateBookingDto) {
    const location = await this.locationRepository.findById(dto.location_id)
    if (!location) {
      throw new NotFoundException('Local não encontrado')
    }

    const overlapping = await this.bookingRepository.findOverlapping(
      dto.location_id,
      dto.date,
      dto.start_time,
      dto.end_time,
    )

    if (overlapping) {
      throw new ConflictException('Já existe um agendamento neste horário para este local')
    }

    return this.bookingRepository.create({
      user_id: userId,
      location_id: dto.location_id,
      date: dto.date,
      start_time: dto.start_time,
      end_time: dto.end_time,
    })
  }

  async findAll() {
    return this.bookingRepository.findAll()
  }

  async findById(id: string) {
    const booking = await this.bookingRepository.findById(id)
    if (!booking) {
      throw new NotFoundException('Agendamento não encontrado')
    }
    return booking
  }

  async findByUserId(userId: string) {
    return this.bookingRepository.findByUserId(userId)
  }

  async findByLocationId(locationId: string) {
    const location = await this.locationRepository.findById(locationId)
    if (!location) {
      throw new NotFoundException('Local não encontrado')
    }
    return this.bookingRepository.findByLocationId(locationId)
  }

  async getAvailability(locationId: string, date: string) {
    const location = await this.locationRepository.findById(locationId)
    if (!location) {
      throw new NotFoundException('Local não encontrado')
    }

    const bookings = await this.bookingRepository.findByLocationAndDate(locationId, date)

    return {
      location_id: locationId,
      location_name: location.name,
      date,
      booked_slots: bookings.map((b) => ({
        start_time: b.start_time,
        end_time: b.end_time,
      })),
    }
  }

  async cancel(bookingId: string, userId: string, userRole: string) {
    const booking = await this.findById(bookingId)

    if (booking.user_id !== userId && userRole !== 'ADMIN') {
      throw new ForbiddenException('Você não tem permissão para cancelar este agendamento')
    }

    return this.bookingRepository.delete(bookingId)
  }
}
