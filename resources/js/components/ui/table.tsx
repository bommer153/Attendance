import * as React from "react"

import { cn } from "@/lib/utils"

function Table({ className, ...props }: React.ComponentProps<"table">) {
  return (
    <div className="bg-card w-full overflow-x-auto rounded-xl border shadow-xs print:rounded-none print:border-0 print:shadow-none">
      <table className={cn("w-full text-sm tabular-nums [&_tbody_tr]:hover:bg-muted/50", className)} {...props} />
    </div>
  )
}

function Th({ className, ...props }: React.ComponentProps<"th">) {
  return (
    <th
      className={cn(
        "bg-muted/60 text-muted-foreground h-11 px-4 text-left text-xs font-semibold whitespace-nowrap print:h-8 print:px-2",
        className
      )}
      {...props}
    />
  )
}

function Td({ className, ...props }: React.ComponentProps<"td">) {
  return <td className={cn("border-t px-4 py-3 align-middle print:px-2 print:py-0.5", className)} {...props} />
}

export { Table, Td, Th }
