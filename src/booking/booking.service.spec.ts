import { describe, it, expect, vi, beforeEach } from 'vitest'
import { Test } from '@nestjs/testing'
import { BookingService } from './booking.service'
import { BookingRepository } from './booking.repository'
import { LocationRepository } from '@/location/location.repository'
import { ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common'

describe('BookingService', () => {
  let bookingService: BookingService

  const mockBookingRepository = {
    create: vi.fn(),
    findAll: vi.fn(),
    findById: vi.fn(),
    findByUserId: vi.fn(),
    findByLocationId: vi.fn(),
    findByLocationAndDate: vi.fn(),
    findOverlapping: vi.fn(),
    delete: vi.fn(),
  }

  const mockLocationRepository = {
    findById: vi.fn(),
  }

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        BookingService,
        { provide: BookingRepository, useValue: mockBookingRepository },
        { provide: LocationRepository, useValue: mockLocationRepository },
      ],
    }).compile()

    bookingService = module.get<BookingService>(BookingService)
    vi.clearAllMocks()
  })

  describe('create', () => {
    const createDto = {
      location_id: 'location-1',
      date: '2024-06-15',
      start_time: '09:00',
      end_time: '10:00',
    }

    it('deve criar um agendamento quando não há conflito', async () => {
      mockLocationRepository.findById.mockResolvedValue({ id: 'location-1', name: 'Auditório A' })
      mockBookingRepository.findOverlapping.mockResolvedValue(null)
      mockBookingRepository.create.mockResolvedValue({ id: 'booking-1', ...createDto })

      const result = await bookingService.create('user-1', createDto)

      expect(result).toHaveProperty('id')
      expect(mockBookingRepository.create).toHaveBeenCalledOnce()
    })

    it('deve lançar NotFoundException se o local não existir', async () => {
      mockLocationRepository.findById.mockResolvedValue(null)

      await expect(bookingService.create('user-1', createDto)).rejects.toThrow(NotFoundException)
    })

    it('deve lançar ConflictException se houver sobreposição de horário', async () => {
      mockLocationRepository.findById.mockResolvedValue({ id: 'location-1', name: 'Auditório A' })
      mockBookingRepository.findOverlapping.mockResolvedValue({ id: 'existing-booking' })

      await expect(bookingService.create('user-1', createDto)).rejects.toThrow(ConflictException)
    })
  })

  describe('findByUserId', () => {
    it('deve retornar os agendamentos do usuário', async () => {
      const bookings = [{ id: 'booking-1', user_id: 'user-1' }]
      mockBookingRepository.findByUserId.mockResolvedValue(bookings)

      const result = await bookingService.findByUserId('user-1')

      expect(result).toEqual(bookings)
    })
  })

  describe('getAvailability', () => {
    it('deve retornar os slots ocupados de um local em uma data', async () => {
      mockLocationRepository.findById.mockResolvedValue({ id: 'location-1', name: 'Auditório A' })
      mockBookingRepository.findByLocationAndDate.mockResolvedValue([
        { start_time: new Date(), end_time: new Date() },
      ])

      const result = await bookingService.getAvailability('location-1', '2024-06-15')

      expect(result).toHaveProperty('booked_slots')
      expect(result.location_name).toBe('Auditório A')
    })
  })

  describe('cancel', () => {
    it('deve permitir ao usuário cancelar seu próprio agendamento', async () => {
      mockBookingRepository.findById.mockResolvedValue({ id: 'booking-1', user_id: 'user-1' })
      mockBookingRepository.delete.mockResolvedValue({ id: 'booking-1' })

      await expect(bookingService.cancel('booking-1', 'user-1', 'USER')).resolves.not.toThrow()
    })

    it('deve lançar ForbiddenException ao tentar cancelar agendamento de outro usuário', async () => {
      mockBookingRepository.findById.mockResolvedValue({ id: 'booking-1', user_id: 'user-2' })

      await expect(bookingService.cancel('booking-1', 'user-1', 'USER')).rejects.toThrow(
        ForbiddenException,
      )
    })

    it('deve permitir ao ADMIN cancelar qualquer agendamento', async () => {
      mockBookingRepository.findById.mockResolvedValue({ id: 'booking-1', user_id: 'user-2' })
      mockBookingRepository.delete.mockResolvedValue({ id: 'booking-1' })

      await expect(bookingService.cancel('booking-1', 'user-1', 'ADMIN')).resolves.not.toThrow()
    })

    it('deve lançar NotFoundException se o agendamento não existir', async () => {
      mockBookingRepository.findById.mockResolvedValue(null)

      await expect(bookingService.cancel('nonexistent', 'user-1', 'USER')).rejects.toThrow(
        NotFoundException,
      )
    })
  })
})
