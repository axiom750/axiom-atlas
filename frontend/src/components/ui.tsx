import { Dialog, Slot, AlertDialog, Select, Tooltip } from 'radix-ui'
import { motion } from 'framer-motion'
import { useState } from 'react'
import { toast } from 'sonner'
import { X, LoaderCircle, Check, ChevronDown, TriangleAlert, UploadCloud } from 'lucide-react'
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
  const button = (
    <Comp
      type="button"
      className={twMerge(clsx(buttonVariants({ variant }), className))}
      {...props}
      title={undefined}
      aria-label={props['aria-label'] || props.title}
    />
  )
  if (!props.title) return button
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>{button}</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content className="tip" sideOffset={7}>
          {props.title}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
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

type Decision = {
  title: string
  detail: string
  action: string
  run: () => void | Promise<void>
  publish?: boolean
}
export function useDecision() {
  const [question, ask] = useState<Decision | null>(null)
  const [waiting, setWaiting] = useState(false)
  function cancel() {
    if (!waiting) ask(null)
  }
  async function accept() {
    if (!question || waiting) return
    setWaiting(true)
    try {
      await question.run()
      ask(null)
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setWaiting(false)
    }
  }
  const dialog = question && (
    <AlertDialog.Root
      open
      onOpenChange={(v) => {
        if (!v) cancel()
      }}
    >
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="overlay decision-layer backdrop-blur-md" />
        <AlertDialog.Content
          asChild
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.repeat) {
              e.preventDefault()
              e.stopPropagation()
              void accept()
            }
          }}
        >
          <motion.div
            className={'modal decision ' + (question.publish ? 'publish' : '')}
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 400, damping: 32 }}
          >
            <div className="decision-icon">
              {question.publish ? <UploadCloud /> : <TriangleAlert />}
            </div>
            <AlertDialog.Title>{question.title}</AlertDialog.Title>
            <AlertDialog.Description>{question.detail}</AlertDialog.Description>
            <footer>
              <AlertDialog.Cancel asChild>
                <Button disabled={waiting} variant="outline">
                  Cancel
                </Button>
              </AlertDialog.Cancel>
              <Button disabled={waiting} onClick={accept}>
                {waiting && <LoaderCircle className="animate-spin" />}
                {question.action}
              </Button>
            </footer>
          </motion.div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )
  return { ask, dialog }
}

export function Choice({
  label,
  value,
  options,
  onChange,
  disabled,
}: {
  label: string
  value: string
  options: [string, string][]
  onChange: (v: string) => void
  disabled?: boolean
}) {
  return (
    <Select.Root
      disabled={disabled}
      value={value || '__empty__'}
      onValueChange={(v) => onChange(v === '__empty__' ? '' : v)}
    >
      <Select.Trigger aria-label={label} className="choice">
        <Select.Value />
        <Select.Icon>
          <ChevronDown />
        </Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Content position="popper" sideOffset={5} className="options">
          <Select.Viewport>
            {options.map(([v, text]) => (
              <Select.Item className="option" key={v} value={v || '__empty__'}>
                <Select.ItemText>{text}</Select.ItemText>
                <Select.ItemIndicator>
                  <Check />
                </Select.ItemIndicator>
              </Select.Item>
            ))}
          </Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  )
}
