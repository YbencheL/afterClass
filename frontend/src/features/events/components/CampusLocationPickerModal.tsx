import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { MapPin, X } from 'lucide-react'
import Um6pCampusMap from './Um6pCampusMap'
import {
  UM6P_LANDMARKS,
  resolveAddressFromPoint,
  resolveEventCampusPosition,
  savePinForAddress,
} from '../utils/um6pCampus'
import Button from '../../../shared/ui/Button'
import Input from '../../../shared/ui/Input'

type CampusLocationPickerModalProps = {
  isOpen: boolean
  initialAddress: string
  onClose: () => void
  onSetLocation: (address: string) => void
}

export default function CampusLocationPickerModal({
  isOpen,
  initialAddress,
  onClose,
  onSetLocation,
}: CampusLocationPickerModalProps) {
  if (!isOpen) return null

  return (
    <CampusLocationPickerContent
      initialAddress={initialAddress}
      onClose={onClose}
      onSetLocation={onSetLocation}
    />
  )
}

function CampusLocationPickerContent({
  initialAddress,
  onClose,
  onSetLocation,
}: {
  initialAddress: string
  onClose: () => void
  onSetLocation: (address: string) => void
}) {
  const initialPos = initialAddress.trim()
    ? resolveEventCampusPosition(initialAddress, 'picker')
    : { lat: UM6P_LANDMARKS[5].lat, lng: UM6P_LANDMARKS[5].lng }

  const [selectedPoint, setSelectedPoint] = useState<{ lat: number; lng: number }>({
    lat: initialPos.lat,
    lng: initialPos.lng,
  })
  const [address, setAddress] = useState(
    initialAddress.trim() || resolveAddressFromPoint(initialPos.lat, initialPos.lng).address,
  )

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [onClose])

  function handlePickPoint(lat: number, lng: number) {
    setSelectedPoint({ lat, lng })
    const resolved = resolveAddressFromPoint(lat, lng)
    setAddress(resolved.address)
  }

  function handleConfirm() {
    const finalAddress = address.trim()
    if (!finalAddress) return
    savePinForAddress(finalAddress, selectedPoint.lat, selectedPoint.lng)
    onSetLocation(finalAddress)
    onClose()
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ac-overlay p-3 backdrop-blur-sm sm:p-5"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="campus-picker-title"
        onClick={(e) => e.stopPropagation()}
        className="flex h-[88dvh] w-full max-w-[1000px] flex-col overflow-hidden rounded-4xl border-4 border-ac-surface-elevated bg-ac-background p-4 shadow-2xl sm:p-6"
      >
        <div className="flex shrink-0 items-center justify-between gap-3">
          <div>
            <h2 id="campus-picker-title" className="text-xl font-medium text-ac-text-strong sm:text-2xl">
              Pick location on UM6P Benguerir map
            </h2>
            <p className="mt-0.5 text-xs text-ac-muted sm:text-sm">
              Click anywhere on the map to drop the pin, drag to pan, and scroll to zoom.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close map picker"
            className="cursor-pointer rounded-full p-2 text-ac-muted transition-colors hover:bg-ac-hover hover:text-ac-text-strong"
          >
            <X size={22} />
          </button>
        </div>

        {/* Quick landmark pills */}
        <div className="custom-scrollbar mt-3 flex shrink-0 gap-1.5 overflow-x-auto pb-1">
          {UM6P_LANDMARKS.map((landmark) => {
            const active = address === landmark.address
            return (
              <button
                key={landmark.id}
                type="button"
                onClick={() => {
                  setSelectedPoint({ lat: landmark.lat, lng: landmark.lng })
                  setAddress(landmark.address)
                }}
                className={`shrink-0 cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  active
                    ? 'border-ac-primary-strong bg-ac-secondary text-ac-text-strong'
                    : 'border-ac-border bg-ac-surface-elevated/90 text-ac-muted hover:bg-ac-surface-elevated hover:text-ac-text-strong'
                }`}
              >
                {landmark.shortName}
              </button>
            )
          })}
        </div>

        <Um6pCampusMap
          mode="picker"
          selectedPoint={selectedPoint}
          onPickPoint={handlePickPoint}
          className="mt-3 min-h-[260px] w-full flex-1"
        />

        <div className="mt-4 flex shrink-0 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <MapPin
              size={18}
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ac-primary-strong"
            />
            <Input
              type="text"
              aria-label="Selected location address"
              value={address}
              maxLength={200}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Click map to pick address"
              className="bg-ac-input py-2.5 pl-10 text-sm"
            />
          </div>

          <div className="flex items-center justify-end gap-2">
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={handleConfirm} disabled={!address.trim()}>
              Set location
            </Button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}
