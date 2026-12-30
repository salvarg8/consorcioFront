import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  MenuItem,
  TextField,
} from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm, useWatch } from 'react-hook-form'
import type { ReactNode } from 'react'
import type { z } from 'zod'
import { getErrorMessage } from '@/shared/lib/http'

type FormValues = Record<string, string>

export interface Field {
  name: string
  label: string
  type?: 'text' | 'email' | 'password' | 'number' | 'date' | 'time' | 'multiline'
  options?: { value: string | number; label: string }[]
  helper?: string
  /** Ocupa media fila en pantallas anchas. */
  half?: boolean
  max?: string
  min?: string
}

interface FormDialogProps<Output> {
  title: string
  description?: string
  fields: Field[]
  schema: z.ZodType<Output, FormValues>
  defaultValues: FormValues
  submitLabel: string
  onSubmit: (output: Output) => Promise<unknown>
  onClose: () => void
  /** Información que depende de lo ingresado, debajo de los campos. */
  children?: (values: FormValues) => ReactNode
}

export function FormDialog<Output>({
  title,
  description,
  fields,
  schema,
  defaultValues,
  submitLabel,
  onSubmit,
  onClose,
  children,
}: FormDialogProps<Output>) {
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues, unknown, Output>({ resolver: zodResolver(schema), defaultValues })

  const values = useWatch({ control })

  const submit = handleSubmit(async (output) => {
    try {
      await onSubmit(output)
      onClose()
    } catch (error) {
      setError('root', { message: getErrorMessage(error) })
    }
  })

  return (
    <Dialog
      open
      onClose={(_, reason) => reason === 'escapeKeyDown' && onClose()}
      maxWidth="sm"
      fullWidth
    >
      <Box component="form" onSubmit={(event) => void submit(event)} noValidate>
        <DialogTitle>{title}</DialogTitle>
        <DialogContent>
          {description && <DialogContentText sx={{ mb: 2 }}>{description}</DialogContentText>}
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
              gap: 2.5,
              pt: 1,
            }}
          >
            {fields.map(({ name, label, type = 'text', options, helper, half, min, max }) => (
              <Controller
                key={name}
                name={name}
                control={control}
                render={({ field: { ref, ...field }, fieldState }) => (
                  <TextField
                    {...field}
                    inputRef={ref}
                    id={`campo-${name}`}
                    label={label}
                    type={type === 'multiline' ? 'text' : type}
                    multiline={type === 'multiline'}
                    minRows={type === 'multiline' ? 2 : 1}
                    select={Boolean(options)}
                    error={fieldState.invalid}
                    helperText={fieldState.error?.message ?? helper}
                    sx={{ gridColumn: half ? 'auto' : '1 / -1' }}
                    slotProps={{
                      htmlInput: {
                        ...(type === 'number' && { step: 'any' }),
                        ...(type === 'password' && { autoComplete: 'new-password' }),
                        ...(min && { min }),
                        ...(max && { max }),
                      },
                      inputLabel: type === 'date' || type === 'time' ? { shrink: true } : {},
                    }}
                  >
                    {options?.map((option) => (
                      <MenuItem key={option.value} value={String(option.value)}>
                        {option.label}
                      </MenuItem>
                    ))}
                  </TextField>
                )}
              />
            ))}
          </Box>
          {children?.({ ...defaultValues, ...(values as FormValues) })}
          {errors.root?.message && (
            <Alert severity="error" sx={{ mt: 2 }}>
              {errors.root.message}
            </Alert>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={onClose} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button type="submit" variant="contained" loading={isSubmitting}>
            {submitLabel}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  )
}
