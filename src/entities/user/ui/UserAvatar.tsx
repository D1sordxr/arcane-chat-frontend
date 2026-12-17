import { Avatar, type AvatarProps } from '@/shared/ui'

export interface UserAvatarProps {
  userId: string
  username: string
  avatarUrl?: string
  size?: AvatarProps['size']
  className?: string
}

export function UserAvatar({
  userId,
  username,
  avatarUrl,
  size = 'md',
  className,
}: UserAvatarProps) {
  return (
    <Avatar
      seed={userId}
      name={username}
      src={avatarUrl || undefined}
      size={size}
      className={className}
    />
  )
}
