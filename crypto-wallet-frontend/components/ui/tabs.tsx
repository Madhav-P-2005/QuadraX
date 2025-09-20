import * as React from "react"

const Tabs = ({ children, value, onValueChange }: any) => {
  return <div className="tabs-wrapper">{children}</div>
}

const TabsList = ({ className, children }: any) => (
  <div className={`inline-flex h-10 items-center justify-center rounded-md bg-muted p-1 text-muted-foreground ${className || ''}`}>
    {children}
  </div>
)

const TabsTrigger = ({ className, children, value }: any) => (
  <button
    className={`inline-flex items-center justify-center whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-medium ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 ${className || ''}`}
  >
    {children}
  </button>
)

const TabsContent = ({ className, children }: any) => (
  <div className={`mt-2 ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${className || ''}`}>
    {children}
  </div>
)

export { Tabs, TabsList, TabsTrigger, TabsContent }
