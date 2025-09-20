// Simplified Select Component without external dependencies
const Select = ({ children, value, onValueChange, className }: any) => {
  return (
    <select
      value={value}
      onChange={(e) => onValueChange && onValueChange(e.target.value)}
      className={`flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${className || ''}`}
    >
      {children}
    </select>
  )
}

const SelectTrigger = ({ children, className, ...props }: any) => (
  <div className={`flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ${className || ''}`} {...props}>
    {children}
  </div>
)

const SelectContent = ({ children, className }: any) => (
  <div className={`relative z-50 max-h-96 min-w-[8rem] overflow-hidden rounded-md border bg-popover text-popover-foreground shadow-md ${className || ''}`}>
    {children}
  </div>
)

const SelectItem = ({ value, children, className }: any) => (
  <option value={value} className={`relative flex w-full cursor-default select-none items-center rounded-sm py-1.5 pl-8 pr-2 text-sm outline-none focus:bg-accent focus:text-accent-foreground ${className || ''}`}>
    {children}
  </option>
)

const SelectValue = ({ placeholder }: any) => <span>{placeholder}</span>

export {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
}
