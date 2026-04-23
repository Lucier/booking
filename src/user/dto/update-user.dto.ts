import { z } from 'zod'

export const updateUserSchema = z
  .object({
    name: z.string().min(3, 'Nome deve ter pelo menos 3 caracteres').optional(),
    email: z.string().email('Email inválido').optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Pelo menos um campo deve ser fornecido',
  })

export type UpdateUserDto = z.infer<typeof updateUserSchema>
