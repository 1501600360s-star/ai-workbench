import React, { useState, useCallback, useRef, useEffect } from 'react'
import { Plus, X, ChevronDown, ChevronUp, Copy, Check } from 'lucide-react'

export type FormFieldType =
  | 'text'
  | 'textarea'
  | 'number'
  | 'select'
  | 'switch'
  | 'slider'
  | 'tags'
  | 'color'

export interface FormFieldOption {
  value: string | number
  label: string
  icon?: React.ReactNode
  color?: string
}

export interface FormField {
  name: string
  label: string
  type: FormFieldType
  placeholder?: string
  defaultValue?: any
  options?: FormFieldOption[]
  min?: number
  max?: number
  step?: number
  rows?: number
  disabled?: boolean
  hint?: string
  suffix?: React.ReactNode
  prefix?: React.ReactNode
}

export interface FormGroup {
  title: string
  description?: string
  fields: FormField[]
  defaultCollapsed?: boolean
}

export type FormSchema = FormGroup[]

export interface DynamicFormProps {
  schema: FormSchema
  values: Record<string, any>
  onChange: (values: Record<string, any>) => void
  onFieldChange?: (name: string, value: any) => void
  className?: string
}

export const DynamicForm: React.FC<DynamicFormProps> = ({
  schema,
  values,
  onChange,
  onFieldChange,
  className = '',
}) => {
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {}
    schema.forEach((group, index) => {
      if (group.defaultCollapsed) {
        initial[`group-${index}`] = true
      }
    })
    return initial
  })

  const toggleGroup = (groupId: string) => {
    setCollapsedGroups((prev) => ({
      ...prev,
      [groupId]: !prev[groupId],
    }))
  }

  const handleFieldChange = useCallback(
    (name: string, value: any) => {
      const newValues = { ...values, [name]: value }
      onChange(newValues)
      onFieldChange?.(name, value)
    },
    [values, onChange, onFieldChange]
  )

  return (
    <div className={`space-y-4 ${className}`}>
      {schema.map((group, groupIndex) => {
        const groupId = `group-${groupIndex}`
        const isCollapsed = collapsedGroups[groupId]

        return (
          <div key={groupId} className="rounded-lg border border-border bg-muted/30 overflow-hidden">
            <button
              type="button"
              onClick={() => toggleGroup(groupId)}
              className="w-full flex items-center justify-between px-3 py-2.5 hover:bg-muted/50 transition-colors"
            >
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-foreground">{group.title}</span>
              </div>
              {isCollapsed ? (
                <ChevronDown size={14} className="text-muted-foreground" />
              ) : (
                <ChevronUp size={14} className="text-muted-foreground" />
              )}
            </button>

            {!isCollapsed && (
              <div className="px-3 pb-3 space-y-3 pt-1">
                {group.description && (
                  <p className="text-xs text-muted-foreground">{group.description}</p>
                )}
                {group.fields.map((field) => (
                  <FormFieldRenderer
                    key={field.name}
                    field={field}
                    value={values[field.name]}
                    onChange={(value) => handleFieldChange(field.name, value)}
                  />
                ))}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

interface FormFieldRendererProps {
  field: FormField
  value: any
  onChange: (value: any) => void
}

const FormFieldRenderer: React.FC<FormFieldRendererProps> = ({ field, value, onChange }) => {
  switch (field.type) {
    case 'text':
      return <TextField field={field} value={value || ''} onChange={onChange} />
    case 'textarea':
      return <TextareaField field={field} value={value || ''} onChange={onChange} />
    case 'number':
      return <NumberField field={field} value={value ?? 0} onChange={onChange} />
    case 'select':
      return <SelectField field={field} value={value} onChange={onChange} />
    case 'switch':
      return <SwitchField field={field} value={!!value} onChange={onChange} />
    case 'slider':
      return <SliderField field={field} value={value ?? 0} onChange={onChange} />
    case 'tags':
      return <TagsField field={field} value={value || []} onChange={onChange} />
    case 'color':
      return <ColorField field={field} value={value || '#6366f1'} onChange={onChange} />
    default:
      return null
  }
}

interface FieldProps {
  field: FormField
  value: any
  onChange: (value: any) => void
}

const FieldLabel: React.FC<{ field: FormField }> = ({ field }) => (
  <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
    {field.label}
  </label>
)

const TextField: React.FC<FieldProps> = ({ field, value, onChange }) => {
  const inputRef = useRef<HTMLInputElement>(null)

  return (
    <div>
      <FieldLabel field={field} />
      <div className="relative">
        {field.prefix && (
          <div className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground">
            {field.prefix}
          </div>
        )}
        <input
          ref={inputRef}
          type="text"
          value={value}
          placeholder={field.placeholder}
          disabled={field.disabled}
          onChange={(e) => onChange(e.target.value)}
          className={`w-full px-3 py-2 rounded-md bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500/50 transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
            field.prefix ? 'pl-8' : ''
          } ${field.suffix ? 'pr-8' : ''}`}
        />
        {field.suffix && (
          <div className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground">
            {field.suffix}
          </div>
        )}
      </div>
      {field.hint && <p className="text-[10px] text-muted-foreground mt-1">{field.hint}</p>}
    </div>
  )
}

const TextareaField: React.FC<FieldProps> = ({ field, value, onChange }) => {
  const wordCount = value.trim() ? value.trim().split(/\s+/).length : 0
  const charCount = value.length
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch (err) {
      console.error('复制失败:', err)
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <label className="text-xs font-medium text-muted-foreground">{field.label}</label>
        <div className="flex items-center gap-2">
          <span className="text-[10px] text-muted-foreground">
            {wordCount} 词 / {charCount} 字
          </span>
          {value && (
            <button
              type="button"
              onClick={handleCopy}
              className="p-1 rounded hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
              title="复制"
            >
              {copied ? <Check size={12} className="text-green-400" /> : <Copy size={12} />}
            </button>
          )}
        </div>
      </div>
      <textarea
        value={value}
        placeholder={field.placeholder}
        rows={field.rows || 4}
        disabled={field.disabled}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-3 py-2 rounded-md bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500/50 resize-none transition-all disabled:opacity-50 disabled:cursor-not-allowed"
      />
      {field.hint && <p className="text-[10px] text-muted-foreground mt-1">{field.hint}</p>}
    </div>
  )
}

const NumberField: React.FC<FieldProps> = ({ field, value, onChange }) => {
  const min = field.min ?? -Infinity
  const max = field.max ?? Infinity
  const step = field.step ?? 1

  const decrement = () => {
    onChange(Math.max(min, value - step))
  }

  const increment = () => {
    onChange(Math.min(max, value + step))
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const num = parseFloat(e.target.value)
    if (!isNaN(num)) {
      onChange(Math.min(max, Math.max(min, num)))
    }
  }

  return (
    <div>
      <FieldLabel field={field} />
      <div className="flex items-stretch">
        <button
          type="button"
          onClick={decrement}
          disabled={field.disabled || value <= min}
          className="px-3 py-2 rounded-l-md bg-muted border border-r-0 border-border text-muted-foreground hover:bg-muted/80 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <span className="text-sm font-medium">−</span>
        </button>
        <input
          type="number"
          value={value}
          min={min}
          max={max}
          step={step}
          disabled={field.disabled}
          onChange={handleChange}
          className="w-full px-3 py-2 bg-background border border-border text-sm text-center focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500/50 transition-all disabled:opacity-50 disabled:cursor-not-allowed [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
        />
        <button
          type="button"
          onClick={increment}
          disabled={field.disabled || value >= max}
          className="px-3 py-2 rounded-r-md bg-muted border border-l-0 border-border text-muted-foreground hover:bg-muted/80 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Plus size={14} />
        </button>
      </div>
      {field.hint && <p className="text-[10px] text-muted-foreground mt-1">{field.hint}</p>}
    </div>
  )
}

const SelectField: React.FC<FieldProps> = ({ field, value, onChange }) => {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const selectedOption = field.options?.find((opt) => opt.value === value)

  return (
    <div ref={containerRef} className="relative">
      <FieldLabel field={field} />
      <button
        type="button"
        onClick={() => !field.disabled && setIsOpen(!isOpen)}
        disabled={field.disabled}
        className="w-full px-3 py-2 rounded-md bg-background border border-border text-sm text-left flex items-center justify-between focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500/50 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <span className={selectedOption ? 'text-foreground' : 'text-muted-foreground'}>
          {selectedOption?.label || field.placeholder || '请选择'}
        </span>
        <ChevronDown size={14} className={`text-muted-foreground transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute z-10 top-full left-0 right-0 mt-1 rounded-md border border-border bg-background shadow-lg overflow-hidden">
          {field.options?.map((option) => (
            <button
              key={String(option.value)}
              type="button"
              onClick={() => {
                onChange(option.value)
                setIsOpen(false)
              }}
              className={`w-full px-3 py-2 text-sm text-left flex items-center gap-2 hover:bg-muted transition-colors ${
                value === option.value ? 'bg-blue-500/10 text-blue-400' : 'text-foreground'
              }`}
            >
              {option.icon && <span className={option.color}>{option.icon}</span>}
              <span>{option.label}</span>
            </button>
          ))}
        </div>
      )}
      {field.hint && <p className="text-[10px] text-muted-foreground mt-1">{field.hint}</p>}
    </div>
  )
}

const SwitchField: React.FC<FieldProps> = ({ field, value, onChange }) => {
  return (
    <div className="flex items-center justify-between">
      <label className="text-xs font-medium text-muted-foreground cursor-pointer" onClick={() => !field.disabled && onChange(!value)}>
        {field.label}
      </label>
      <button
        type="button"
        onClick={() => !field.disabled && onChange(!value)}
        disabled={field.disabled}
        className={`relative w-10 h-5 rounded-full transition-colors duration-200 ${
          value ? 'bg-blue-500' : 'bg-muted'
        } disabled:opacity-50 disabled:cursor-not-allowed`}
      >
        <span
          className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow-sm transition-transform duration-200 ${
            value ? 'translate-x-5' : 'translate-x-0.5'
          }`}
        />
      </button>
    </div>
  )
}

const SliderField: React.FC<FieldProps> = ({ field, value, onChange }) => {
  const min = field.min ?? 0
  const max = field.max ?? 100
  const step = field.step ?? 1

  const percentage = ((value - min) / (max - min)) * 100

  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <label className="text-xs font-medium text-muted-foreground">{field.label}</label>
        <span className="text-xs text-foreground font-mono">{value}</span>
      </div>
      <div className="relative h-6 flex items-center">
        <div className="absolute inset-x-0 h-1.5 rounded-full bg-muted overflow-hidden">
          <div
            className="h-full bg-blue-500 rounded-full transition-all"
            style={{ width: `${percentage}%` }}
          />
        </div>
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          disabled={field.disabled}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
        />
        <div
          className="absolute w-4 h-4 rounded-full bg-white border-2 border-blue-500 shadow-md pointer-events-none transition-all"
          style={{ left: `calc(${percentage}% - 8px)` }}
        />
      </div>
      <div className="flex justify-between mt-1">
        <span className="text-[10px] text-muted-foreground">{min}</span>
        <span className="text-[10px] text-muted-foreground">{max}</span>
      </div>
      {field.hint && <p className="text-[10px] text-muted-foreground mt-1">{field.hint}</p>}
    </div>
  )
}

const TagsField: React.FC<FieldProps> = ({ field, value, onChange }) => {
  const [inputValue, setInputValue] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const tags: string[] = Array.isArray(value) ? value : []

  const addTag = (tag: string) => {
    const trimmed = tag.trim()
    if (trimmed && !tags.includes(trimmed)) {
      onChange([...tags, trimmed])
    }
    setInputValue('')
  }

  const removeTag = (index: number) => {
    const newTags = tags.filter((_, i) => i !== index)
    onChange(newTags)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      addTag(inputValue)
    } else if (e.key === 'Backspace' && !inputValue && tags.length > 0) {
      removeTag(tags.length - 1)
    }
  }

  const handleBlur = () => {
    if (inputValue.trim()) {
      addTag(inputValue)
    }
  }

  return (
    <div>
      <FieldLabel field={field} />
      <div
        className="w-full min-h-[38px] px-2 py-1.5 rounded-md bg-background border border-border text-sm focus-within:ring-2 focus-within:ring-blue-500/30 focus-within:border-blue-500/50 transition-all flex flex-wrap gap-1.5 items-center cursor-text"
        onClick={() => inputRef.current?.focus()}
      >
        {tags.map((tag, index) => (
          <span
            key={index}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-500/20 text-blue-400 text-xs"
          >
            {tag}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                removeTag(index)
              }}
              className="hover:text-blue-300 transition-colors"
            >
              <X size={10} />
            </button>
          </span>
        ))}
        <input
          ref={inputRef}
          type="text"
          value={inputValue}
          placeholder={tags.length === 0 ? field.placeholder || '输入标签后按回车添加...' : ''}
          disabled={field.disabled}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={handleBlur}
          className="flex-1 min-w-[80px] bg-transparent border-none outline-none text-sm placeholder:text-muted-foreground disabled:cursor-not-allowed"
        />
      </div>
      {field.hint && <p className="text-[10px] text-muted-foreground mt-1">{field.hint}</p>}
    </div>
  )
}

const ColorField: React.FC<FieldProps> = ({ field, value, onChange }) => {
  const presetColors = [
    '#6366f1', '#8b5cf6', '#a855f7', '#d946ef',
    '#ec4899', '#f43f5e', '#ef4444', '#f97316',
    '#eab308', '#84cc16', '#22c55e', '#10b981',
    '#14b8a6', '#06b6d4', '#0ea5e9', '#3b82f6',
  ]

  return (
    <div>
      <FieldLabel field={field} />
      <div className="flex items-center gap-3">
        <div className="relative">
          <input
            type="color"
            value={value}
            disabled={field.disabled}
            onChange={(e) => onChange(e.target.value)}
            className="w-10 h-10 rounded-md border border-border cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          />
        </div>
        <input
          type="text"
          value={value}
          disabled={field.disabled}
          onChange={(e) => onChange(e.target.value)}
          className="flex-1 px-3 py-2 rounded-md bg-background border border-border text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500/50 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        />
      </div>
      <div className="grid grid-cols-8 gap-1 mt-2">
        {presetColors.map((color) => (
          <button
            key={color}
            type="button"
            onClick={() => onChange(color)}
            disabled={field.disabled}
            className={`w-full aspect-square rounded border transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
              value === color ? 'border-white ring-2 ring-blue-500' : 'border-border'
            }`}
            style={{ backgroundColor: color }}
          />
        ))}
      </div>
      {field.hint && <p className="text-[10px] text-muted-foreground mt-1">{field.hint}</p>}
    </div>
  )
}

export default DynamicForm
