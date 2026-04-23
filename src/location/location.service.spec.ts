import { describe, it, expect, vi, beforeEach } from 'vitest'
import { Test } from '@nestjs/testing'
import { LocationService } from './location.service'
import { LocationRepository } from './location.repository'
import { NotFoundException } from '@nestjs/common'

describe('LocationService', () => {
  let locationService: LocationService

  const mockLocationRepository = {
    create: vi.fn(),
    findAll: vi.fn(),
    findById: vi.fn(),
    delete: vi.fn(),
  }

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        LocationService,
        { provide: LocationRepository, useValue: mockLocationRepository },
      ],
    }).compile()

    locationService = module.get<LocationService>(LocationService)
    vi.clearAllMocks()
  })

  describe('create', () => {
    it('deve criar um local com sucesso', async () => {
      const dto = { name: 'Auditório A' }
      const expected = { id: 'location-1', name: 'Auditório A', created_at: new Date() }
      mockLocationRepository.create.mockResolvedValue(expected)

      const result = await locationService.create(dto)

      expect(result).toEqual(expected)
      expect(mockLocationRepository.create).toHaveBeenCalledWith(dto)
    })
  })

  describe('findAll', () => {
    it('deve retornar todos os locais', async () => {
      const locations = [
        { id: 'location-1', name: 'Auditório A', created_at: new Date() },
        { id: 'location-2', name: 'Auditório B', created_at: new Date() },
      ]
      mockLocationRepository.findAll.mockResolvedValue(locations)

      const result = await locationService.findAll()

      expect(result).toHaveLength(2)
      expect(mockLocationRepository.findAll).toHaveBeenCalled()
    })
  })

  describe('findById', () => {
    it('deve retornar um local pelo ID', async () => {
      const location = { id: 'location-1', name: 'Auditório A', created_at: new Date() }
      mockLocationRepository.findById.mockResolvedValue(location)

      const result = await locationService.findById('location-1')

      expect(result).toEqual(location)
    })

    it('deve lançar NotFoundException se o local não existir', async () => {
      mockLocationRepository.findById.mockResolvedValue(null)

      await expect(locationService.findById('nonexistent')).rejects.toThrow(NotFoundException)
    })
  })

  describe('delete', () => {
    it('deve deletar um local existente', async () => {
      const location = { id: 'location-1', name: 'Auditório A', created_at: new Date() }
      mockLocationRepository.findById.mockResolvedValue(location)
      mockLocationRepository.delete.mockResolvedValue(location)

      await expect(locationService.delete('location-1')).resolves.not.toThrow()
    })

    it('deve lançar NotFoundException ao tentar deletar local inexistente', async () => {
      mockLocationRepository.findById.mockResolvedValue(null)

      await expect(locationService.delete('nonexistent')).rejects.toThrow(NotFoundException)
    })
  })
})
