import { z } from 'zod'

export const createLocationSchema = z.object({
  name: z.string().min(3, 'Nome deve ter pelo menos 3 caracteres'),
})

export type CreateLocationDto = z.infer<typeof createLocationSchema>
