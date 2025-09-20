// Simplified Avatar Component without external dependencies
const Avatar = ({ className, children, ...props }: any) => (
  <div
    className={`relative flex h-10 w-10 shrink-0 overflow-hidden rounded-full ${className || ''}`}
    {...props}
  >
    {children}
  </div>
)

const AvatarImage = ({ src, alt, className, ...props }: any) => (
  <img
    src={src}
    alt={alt}
    className={`aspect-square h-full w-full object-cover ${className || ''}`}
    {...props}
  />
)

const AvatarFallback = ({ children, className, ...props }: any) => (
  <div
    className={`flex h-full w-full items-center justify-center rounded-full bg-gray-200 text-gray-600 font-medium ${className || ''}`}
    {...props}
  >
    {children}
  </div>
)

export { Avatar, AvatarImage, AvatarFallback }
