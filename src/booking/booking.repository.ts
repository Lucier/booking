import { Injectable } from '@nestjs/common'
import { PrismaService } from '@/prisma/prisma.service'

type CreateBookingData = {
  user_id: string
  location_id: string
  date: string
  start_time: string
  end_time: string
}

@Injectable()
export class BookingRepository {
  constructor(private prisma: PrismaService) {}

  private toTimeDate(time: string): Date {
    return new Date(`1970-01-01T${time}:00.000Z`)
  }

  private toDateObj(date: string): Date {
    return new Date(`${date}T00:00:00.000Z`)
  }

  async create(data: CreateBookingData) {
    return this.prisma.booking.create({
      data: {
        user_id: data.user_id,
        location_id: data.location_id,
        date: this.toDateObj(data.date),
        start_time: this.toTimeDate(data.start_time),
        end_time: this.toTimeDate(data.end_time),
      },
      include: {
        user: { select: { id: true, name: true, email: true } },
        location: true,
      },
    })
  }

  async findOverlapping(
    location_id: string,
    date: string,
    start_time: string,
    end_time: string,
    excludeId?: string,
  ) {
    return this.prisma.booking.findFirst({
      where: {
        location_id,
        date: this.toDateObj(date),
        id: excludeId ? { not: excludeId } : undefined,
        AND: [
          { start_time: { lt: this.toTimeDate(end_time) } },
          { end_time: { gt: this.toTimeDate(start_time) } },
        ],
      },
    })
  }

  async findAll() {
    return this.prisma.booking.findMany({
      include: {
        user: { select: { id: true, name: true, email: true } },
        location: true,
      },
      orderBy: [{ date: 'asc' }, { start_time: 'asc' }],
    })
  }

  async findById(id: string) {
    return this.prisma.booking.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, name: true, email: true } },
        location: true,
      },
    })
  }

  async findByUserId(user_id: string) {
    return this.prisma.booking.findMany({
      where: { user_id },
      include: { location: true },
      orderBy: [{ date: 'asc' }, { start_time: 'asc' }],
    })
  }

  async findByLocationId(location_id: string) {
    return this.prisma.booking.findMany({
      where: { location_id },
      include: { user: { select: { id: true, name: true, email: true } } },
      orderBy: [{ date: 'asc' }, { start_time: 'asc' }],
    })
  }

  async findByLocationAndDate(location_id: string, date: string) {
    return this.prisma.booking.findMany({
      where: { location_id, date: this.toDateObj(date) },
      orderBy: { start_time: 'asc' },
    })
  }

  async delete(id: string) {
    return this.prisma.booking.delete({ where: { id } })
  }
}
