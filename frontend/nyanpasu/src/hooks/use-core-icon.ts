import ClashMeta from '@/assets/image/core/clash.meta.png'
import { ClashCore } from '@nyanpasu/rpc/types'

export default function useCoreIcon(core?: ClashCore | 'meow-alpha' | null) {
  switch (core) {
    case 'mihomo':
      return ClashMeta
    // sync from backend
    default:
      return ClashMeta
  }
}
