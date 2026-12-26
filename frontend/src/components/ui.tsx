import { Dialog, Slot } from 'radix-ui'
import { motion } from 'framer-motion'
import { X } from 'lucide-react'
import { cva } from 'class-variance-authority'
import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import type { ComponentProps, ReactNode } from 'react'

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-50',
  {
    variants: { variant: { default: 'primary', ghost: 'ghost', outline: 'outline-btn' } },
    defaultVariants: { variant: 'default' },
  },
)
export function Button({
  asChild,
  variant,
  className,
  ...props
}: ComponentProps<'button'> & { asChild?: boolean; variant?: 'default' | 'ghost' | 'outline' }) {
  const Comp = asChild ? Slot.Root : 'button'
  return (
    <Comp
      type="button"
      className={twMerge(clsx(buttonVariants({ variant }), className))}
      {...props}
    />
  )
}
export function Modal({
  title,
  close,
  children,
  kind = '',
}: {
  title: string
  close: () => void
  children: ReactNode
  kind?: string
}) {
  return (
    <Dialog.Root open onOpenChange={(v) => !v && close()}>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay backdrop-blur-md" />
        <Dialog.Content aria-describedby={undefined} asChild>
          <motion.div
            className={'modal ' + kind}
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: 'spring', damping: 30, stiffness: 390 }}
          >
            <div className="modal-title">
              <Dialog.Title>{title}</Dialog.Title>
              <Dialog.Close asChild>
                <Button title="Close" variant="ghost">
                  <X />
                </Button>
              </Dialog.Close>
            </div>
            {children}
          </motion.div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
