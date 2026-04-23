import { Injectable, NotFoundException } from '@nestjs/common'
import { LocationRepository } from './location.repository'
import { CreateLocationDto } from './dto/create-location.dto'

@Injectable()
export class LocationService {
  constructor(private locationRepository: LocationRepository) {}

  async create(dto: CreateLocationDto) {
    return this.locationRepository.create(dto)
  }

  async findAll() {
    return this.locationRepository.findAll()
  }

  async findById(id: string) {
    const location = await this.locationRepository.findById(id)
    if (!location) {
      throw new NotFoundException('Local não encontrado')
    }
    return location
  }

  async delete(id: string) {
    await this.findById(id)
    return this.locationRepository.delete(id)
  }
}
