import { z } from 'zod'

// Los formularios trabajan con texto; estos esquemas lo convierten a lo que espera la API.
export const requiredText = (message: string) => z.string().trim().min(1, message)
export const optionalText = z
  .string()
  .trim()
  .transform((value) => value || null)

export const requiredNumber = (message: string) =>
  requiredText(message).transform(Number).pipe(z.number('Ingresá un número'))

export const optionalInteger = z
  .string()
  .trim()
  .transform((value) => (value ? Number(value) : null))
  .pipe(z.int('Ingresá un número entero').positive('Tiene que ser mayor a 0').nullable())

export const requiredId = (message: string) => requiredText(message).transform(Number)
