import { ChevronLeft, MapPin, Plus, Trash, Upload } from 'lucide-react'
import '../../landing/landing.css'
import { useState, type ChangeEvent, useEffect, useRef, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router'
import {
  createEvent,
  deleteEventCover,
  deleteEventImage,
  getEventDetails,
  updateEvent,
  uploadEventImage,
} from '../api/events.api'
import type { CreateEventRequest } from '../types/event.types'
import LoadingSpinner from '../../../shared/ui/LoadingSpinner'
import Input from '../../../shared/ui/Input'
import Textarea from '../../../shared/ui/Textarea'
import Select from '../../../shared/ui/Select'
import Alert from '../../../shared/ui/Alert'
import Button from '../../../shared/ui/Button'
import ConfirmModal from '../../../shared/ui/ConfirmModal'
import CampusLocationPickerModal from '../components/CampusLocationPickerModal'
import { resolveImageUrl } from '../../../shared/utils/resolveImageUrl'
import { useToast } from '../../../shared/ui/useToast'
import { MAX_EVENT_IMAGES } from '../utils/eventImages'

type GalleryDraftItem = {
  id: string
  previewUrl: string
  file?: File
  isExisting: boolean
}

function getTodayLocalDate() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function toLocalDateInput(iso: string) {
  const date = new Date(iso)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function toLocalTimeInput(iso: string) {
  const date = new Date(iso)
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `${hours}:${minutes}`
}

export default function CreateEventPage() {
  const { eventId } = useParams<{ eventId?: string }>()
  const isEditMode = Boolean(eventId)
  const { showToast } = useToast()

  const [form, setForm] = useState({
    title: '',
    category: '',
    place: '',
    date: '',
    startTime: '',
    endTime: '',
    needed_people: 8,
    description: '',
  })
  const [initialFormSnapshot, setInitialFormSnapshot] = useState<typeof form | null>(null)
  const [minNeededPeople, setMinNeededPeople] = useState(1)
  const [galleryItems, setGalleryItems] = useState<GalleryDraftItem[]>([])
  const [removedImageIds, setRemovedImageIds] = useState<string[]>([])
  const [isLoadingEvent, setIsLoadingEvent] = useState(isEditMode)
  const [loadEventError, setLoadEventError] = useState('')
  const [imageError, setImageError] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const imageInputRef = useRef<HTMLInputElement>(null)
  const blobUrlsRef = useRef<string[]>([])
  const navigate = useNavigate()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false)
  const [isMapPickerOpen, setIsMapPickerOpen] = useState(false)
  const todayDate = getTodayLocalDate()

  useEffect(() => {
    if (!eventId) return

    const controller = new AbortController()
    async function loadExisting() {
      try {
        const details = await getEventDetails(eventId!, controller.signal)
        if (controller.signal.aborted) return

        if (!details.is_creator) {
          setLoadEventError('Only the event creator can edit this event.')
          return
        }
        if (details.status !== 'open' || new Date(details.starts_at).getTime() <= Date.now()) {
          setLoadEventError('This event is closed or has already started and can no longer be edited.')
          return
        }

        const loadedForm = {
          title: details.title,
          category: details.category,
          place: details.place,
          date: toLocalDateInput(details.starts_at),
          startTime: toLocalTimeInput(details.starts_at),
          endTime: toLocalTimeInput(details.ends_at),
          needed_people: details.needed_people,
          description: details.description ?? '',
        }
        setForm(loadedForm)
        setInitialFormSnapshot(loadedForm)
        setMinNeededPeople(Math.max(1, details.accepted_count))
        const loadedImages: GalleryDraftItem[] =
          details.images && details.images.length > 0
            ? details.images.map((item) => ({
                id: item.id,
                previewUrl: resolveImageUrl(item.image_url) ?? item.image_url,
                isExisting: true,
              }))
            : details.cover_image_url
              ? [
                  {
                    id: 'cover',
                    previewUrl: resolveImageUrl(details.cover_image_url) ?? details.cover_image_url,
                    isExisting: true,
                  },
                ]
              : []
        setGalleryItems(loadedImages)
        setRemovedImageIds([])
      } catch (err) {
        if (!controller.signal.aborted) {
          setLoadEventError(err instanceof Error ? err.message : 'Failed to load event for editing.')
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoadingEvent(false)
        }
      }
    }

    void loadExisting()
    return () => controller.abort()
  }, [eventId])

  function handleCancel() {
    if (hasUnsavedChanges) {
      setShowDiscardConfirm(true)
      return
    }

    navigate(-1)
  }

  function validateForm() {
    const newErrors: Record<string, string> = {}

    if (!form.title.trim()) {
      newErrors.title = 'Event title is required'
    } else if (form.title.trim().length < 3) {
      newErrors.title = 'Event title must contain at least 3 characters.'
    }

    if (!form.category) {
      newErrors.category = 'Please select a category'
    }

    if (!form.place.trim()) {
      newErrors.place = 'Event location is required'
    }

    if (!form.date) {
      newErrors.date = 'Event date is required.'
    }

    if (!form.startTime) {
      newErrors.startTime = 'Start time is required.'
    }

    if (!form.endTime) {
      newErrors.endTime = 'End time is required.'
    }

    if (form.date && form.startTime) {
      const startDateTime = new Date(`${form.date}T${form.startTime}`)

      const now = new Date()
      if (startDateTime <= now) {
        newErrors.startTime = 'The event must start in the future.'
      }
    }

    if (form.startTime && form.endTime) {
      if (form.endTime <= form.startTime) {
        newErrors.endTime = 'End time must be after start time.'
      }
    }

    if (form.needed_people < minNeededPeople) {
      newErrors.needed_people = `Capacity cannot be lower than ${minNeededPeople} accepted participants.`
    }

    setErrors(newErrors)

    return Object.keys(newErrors).length === 0
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (isSubmitting) return

    if (!validateForm()) {
      return
    }

    const payload: CreateEventRequest = {
      title: form.title.trim(),
      category: form.category,
      place: form.place.trim(),
      needed_people: form.needed_people,
      description: form.description.trim(),
      starts_at: new Date(`${form.date}T${form.startTime}`).toISOString(),
      ends_at: new Date(`${form.date}T${form.endTime}`).toISOString(),
    }

    setIsSubmitting(true)
    setSubmitError('')

    try {
      if (isEditMode && eventId) {
        await updateEvent(eventId, payload)

        const newFiles = galleryItems
          .filter((item) => !item.isExisting && item.file)
          .map((item) => item.file!)

        let failedUploads = 0
        if (removedImageIds.length > 0 || newFiles.length > 0) {
          setIsUploading(true)
          try {
            for (const removedId of removedImageIds) {
              try {
                if (removedId === 'cover') {
                  await deleteEventCover(eventId)
                } else {
                  await deleteEventImage(eventId, removedId)
                }
              } catch (error) {
                console.error('Failed to remove event image:', error)
              }
            }

            for (const file of newFiles) {
              try {
                await uploadEventImage(eventId, file)
              } catch (error) {
                failedUploads += 1
                console.error('Failed to upload event image:', error)
              }
            }
          } finally {
            setIsUploading(false)
          }
        }

        if (failedUploads > 0) {
          showToast({
            message: `Event updated, but ${failedUploads} image${failedUploads === 1 ? '' : 's'} could not be uploaded.`,
            variant: 'info',
          })
        } else {
          showToast({ message: 'Event updated successfully!', variant: 'success' })
        }
        navigate(`/events/${eventId}`, { replace: true })
        return
      }

      const createdEvent = await createEvent(payload)

      let successMessage = 'Your event has been created successfully!'
      const filesToUpload = galleryItems
        .filter((item) => !item.isExisting && item.file)
        .map((item) => item.file!)

      if (filesToUpload.length > 0) {
        setIsUploading(true)
        let failedUploads = 0
        try {
          for (const file of filesToUpload) {
            try {
              await uploadEventImage(createdEvent.id, file)
            } catch (error) {
              failedUploads += 1
              console.error('Failed to upload event image:', error)
            }
          }
        } finally {
          setIsUploading(false)
        }

        if (failedUploads > 0) {
          successMessage = `Your event was created, but ${failedUploads} image${failedUploads === 1 ? '' : 's'} could not be uploaded.`
        }
      }

      navigate('/my-events', {
        replace: true,
        state: {
          successMessage,
        },
      })
    } catch (error) {
      if (error instanceof Error) setSubmitError(error.message)
      else setSubmitError('Something went wrong. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  function handleImageChange(event: ChangeEvent<HTMLInputElement>) {
    const selectedFiles = Array.from(event.target.files ?? [])
    if (selectedFiles.length === 0) return

    setImageError('')

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
    const remainingSlots = MAX_EVENT_IMAGES - galleryItems.length

    if (remainingSlots <= 0) {
      setImageError(`You can upload up to ${MAX_EVENT_IMAGES} images per event.`)
      event.target.value = ''
      return
    }

    const errorsList: string[] = []
    const acceptedItems: GalleryDraftItem[] = []

    for (const file of selectedFiles) {
      if (acceptedItems.length >= remainingSlots) {
        errorsList.push(`Only ${MAX_EVENT_IMAGES} images are allowed per event.`)
        break
      }
      if (!allowedTypes.includes(file.type)) {
        errorsList.push(`"${file.name}" must be JPG, PNG, WEBP, or GIF.`)
        continue
      }
      if (file.size > 5 * 1024 * 1024) {
        errorsList.push(`"${file.name}" exceeds the 5 MB limit.`)
        continue
      }

      const previewUrl = URL.createObjectURL(file)
      blobUrlsRef.current.push(previewUrl)
      acceptedItems.push({
        id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
        previewUrl,
        file,
        isExisting: false,
      })
    }

    if (acceptedItems.length > 0) {
      setGalleryItems((previous) => [...previous, ...acceptedItems])
    }
    if (errorsList.length > 0) {
      setImageError(errorsList[0])
    }

    event.target.value = ''
  }

  function handleRemoveImage(targetId: string) {
    const target = galleryItems.find((item) => item.id === targetId)
    if (!target) return

    if (target.isExisting) {
      setRemovedImageIds((previous) =>
        previous.includes(target.id) ? previous : [...previous, target.id],
      )
    } else if (target.previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(target.previewUrl)
      blobUrlsRef.current = blobUrlsRef.current.filter((url) => url !== target.previewUrl)
    }

    setGalleryItems((previous) => previous.filter((item) => item.id !== targetId))
    setImageError('')
  }

  useEffect(() => {
    const urls = blobUrlsRef.current
    return () => {
      for (const url of urls) {
        URL.revokeObjectURL(url)
      }
    }
  }, [])

  function clearError(field: string) {
    setErrors((previous) => ({
      ...previous,
      [field]: '',
    }))
  }

  const hasNewImages = galleryItems.some((item) => !item.isExisting)
  const hasUnsavedChanges = isEditMode
    ? Boolean(
        initialFormSnapshot &&
          (form.title !== initialFormSnapshot.title ||
            form.category !== initialFormSnapshot.category ||
            form.place !== initialFormSnapshot.place ||
            form.date !== initialFormSnapshot.date ||
            form.startTime !== initialFormSnapshot.startTime ||
            form.endTime !== initialFormSnapshot.endTime ||
            form.needed_people !== initialFormSnapshot.needed_people ||
            form.description !== initialFormSnapshot.description ||
            hasNewImages ||
            removedImageIds.length > 0),
      )
    : form.title !== '' ||
      form.category !== '' ||
      form.place !== '' ||
      form.date !== '' ||
      form.startTime !== '' ||
      form.endTime !== '' ||
      form.needed_people !== 8 ||
      form.description !== '' ||
      hasNewImages
  return (
    <main className="mt-2 min-h-[calc(100dvh-6rem)] w-full px-2 pb-2">
      <div className="relative isolate flex h-[98dvh] flex-col overflow-hidden rounded-4xl border border-ac-border bg-ac-background pt-20 pb-2 px-2">
        <div className="hero-rings" aria-hidden="true" />
        <div className="bg-ac-surface/75 border border-ac-border/60 rounded-4xl flex-1 min-h-0 px-2 py-4 flex flex-col gap-4">
          <div className="flex items-center gap-2 px-6 py-1">
            <button
              type="button"
              onClick={handleCancel}
              aria-label="Go back"
              className="cursor-pointer bg-ac-secondary text-ac-text-strong rounded-full p-1 transition-colors hover:bg-ac-secondary-hover"
            >
              <ChevronLeft />
            </button>
            <h1 className="text-2xl text-ac-text-strong">
              {isEditMode ? 'Edit event details' : 'Fill all fields to create the event'}
            </h1>
          </div>
          <div className="custom-scrollbar min-h-0 flex-1 overflow-y-auto rounded-4xl border border-ac-border bg-ac-surface p-2">
            {isLoadingEvent ? (
              <div className="flex h-full flex-col items-center justify-center gap-3 py-16">
                <LoadingSpinner size={34} className="text-ac-primary-strong" />
                <p className="text-sm text-ac-muted">Loading event...</p>
              </div>
            ) : loadEventError ? (
              <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
                <Alert variant="error">{loadEventError}</Alert>
                <Button onClick={() => navigate(-1)}>Go back</Button>
              </div>
            ) : (
            <form
              className="grid grid-cols-1 gap-6 p-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]"
              onSubmit={handleSubmit}
            >
              <div className="min-w-0 space-y-6">
                <section className="space-y-5">
                  <h2 className="text-xl font-medium text-ac-text-strong">General info</h2>
                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    <div className="space-y-2">
                      <div className="flex items-baseline justify-between gap-2">
                        <label htmlFor="event-title" className="block text-lg text-ac-text-strong">
                          Event title<span className="text-ac-danger text-[16px]"> *</span>
                        </label>
                        <span className="text-xs text-ac-muted tabular-nums">
                          {form.title.length}/100
                        </span>
                      </div>
                      <Input
                        type="text"
                        id="event-title"
                        placeholder="Enter event title"
                        value={form.title}
                        maxLength={100}
                        onChange={(event) => {
                          setForm((prev) => ({
                            ...prev,
                            title: event.target.value,
                          }))

                          clearError('title')
                        }}
                        invalid={Boolean(errors.title)}
                      />
                      {errors.title && <p className="text-sm text-ac-danger">{errors.title}</p>}
                    </div>
                    <div className="space-y-2">
                      <label htmlFor="event-category" className="block text-lg text-ac-text-strong">
                        Choose category<span className="text-ac-danger text-[16px]"> *</span>
                      </label>
                      <Select
                        id="event-category"
                        value={form.category}
                        onChange={(event) => {
                          setForm((prev) => ({
                            ...prev,
                            category: event.target.value,
                          }))
                          clearError('category')
                        }}
                        invalid={Boolean(errors.category)}
                      >
                        <option value="">Drop down to choose</option>
                        <option value="sports">Sports</option>
                        <option value="games">Games</option>
                        <option value="education">Education</option>
                        <option value="social">Social</option>
                        <option value="arts">Arts</option>
                        <option value="outdoors">Outdoors</option>
                        <option value="technology">Technology</option>
                        <option value="other">Other</option>
                      </Select>
                      {errors.category && <p className="text-sm text-ac-danger">{errors.category}</p>}
                    </div>
                  </div>
                </section>
                <section className="space-y-5 border-t border-ac-border pt-6">
                  <h2 className="text-xl font-medium text-ac-text-strong">Location and date</h2>

                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    <div className="space-y-2">
                      <label htmlFor="event-place" className="block text-lg text-ac-text-strong">
                        Event location<span className="text-ac-danger text-[16px]"> *</span>
                      </label>

                      <div className="relative">
                        <Input
                          type="text"
                          id="event-place"
                          placeholder="Enter or pick location on map"
                          value={form.place}
                          maxLength={200}
                          onChange={(event) => {
                            setForm((prev) => ({
                              ...prev,
                              place: event.target.value,
                            }))
                            clearError('place')
                          }}
                          invalid={Boolean(errors.place)}
                          className="pr-12"
                        />
                        <button
                          type="button"
                          onClick={() => setIsMapPickerOpen(true)}
                          aria-label="Pick location on UM6P campus map"
                          title="Pick location on campus map"
                          className="absolute top-1/2 right-2.5 grid size-8 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-ac-secondary text-ac-primary-strong transition-colors hover:bg-ac-secondary-hover"
                        >
                          <MapPin size={18} aria-hidden="true" />
                        </button>
                      </div>
                      {errors.place && <p className="text-sm text-ac-danger">{errors.place}</p>}
                    </div>
                    <div className="space-y-2">
                      <label htmlFor="event-date" className="block text-lg text-ac-text-strong">
                        Event date<span className="text-ac-danger text-[16px]"> *</span>
                      </label>

                      <Input
                        id="event-date"
                        type="date"
                        min={todayDate}
                        value={form.date}
                        onChange={(event) => {
                          setForm((previous) => ({
                            ...previous,
                            date: event.target.value,
                          }))
                          clearError('date')
                          clearError('startTime')
                        }}
                        invalid={Boolean(errors.date)}
                      />
                      {errors.date && <p className="text-sm text-ac-danger">{errors.date}</p>}
                    </div>
                    <div className="space-y-2 relative">
                      <label htmlFor="event-start-time" className="block text-lg text-ac-text-strong">
                        Event start time<span className="text-ac-danger text-[16px]"> *</span>
                      </label>
                      <Input
                        id="event-start-time"
                        type="time"
                        value={form.startTime}
                        onChange={(event) => {
                          setForm((previous) => ({
                            ...previous,
                            startTime: event.target.value,
                          }))
                          clearError('startTime')
                          clearError('endTime')
                        }}
                        invalid={Boolean(errors.startTime)}
                      />
                      {errors.startTime && (
                        <p className="text-sm text-ac-danger">{errors.startTime}</p>
                      )}
                    </div>
                    <div className="space-y-2 relative">
                      <label htmlFor="event-end-time" className="block text-lg text-ac-text-strong">
                        Event end time<span className="text-ac-danger text-[16px]"> *</span>
                      </label>
                      <Input
                        id="event-end-time"
                        type="time"
                        value={form.endTime}
                        onChange={(event) => {
                          setForm((previous) => ({
                            ...previous,
                            endTime: event.target.value,
                          }))
                          clearError('endTime')
                        }}
                        invalid={Boolean(errors.endTime)}
                      />
                      {errors.endTime && <p className="text-sm text-ac-danger">{errors.endTime}</p>}
                    </div>
                  </div>
                </section>

                <section className="space-y-5 border-t border-ac-border pt-6">
                  <div>
                    <label
                      htmlFor="event-members"
                      className="block text-lg font-medium text-ac-text-strong"
                    >
                      Event max members<span className="text-ac-danger text-[16px]"> *</span>
                    </label>
                    <p className="mt-1 text-sm text-ac-muted">Drag to select the number</p>
                  </div>
                  <div>
                    <div className="bg-ac-border h-[2px] w-full mb-2"></div>
                    <div className="rounded-2xl bg-ac-secondary/70 px-5 py-3">
                      <div className="relative flex h-10 items-center ">
                        <div
                          aria-hidden="true"
                          className="flex w-full items-center justify-between"
                        >
                          {Array.from({ length: 50 }, (_, index) => {
                            const number = index + 1

                            return (
                              <span
                                key={number}
                                className={`size-1 rounded-full sm:size-2 ${
                                  number <= form.needed_people ? 'bg-ac-primary-strong' : 'bg-ac-border-strong'
                                }`}
                              />
                            )
                          })}
                        </div>

                        <input
                          id="event-members"
                          type="range"
                          min={minNeededPeople}
                          max={50}
                          step={1}
                          value={form.needed_people}
                          onChange={(event) => {
                            setForm((previous) => ({
                              ...previous,
                              needed_people: Number(event.target.value),
                            }))
                            clearError('needed_people')
                          }}
                          className="peer absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
                        />

                        <div
                          aria-hidden="true"
                          style={{
                            left: `${
                              ((form.needed_people - minNeededPeople) /
                                Math.max(1, 50 - minNeededPeople)) *
                              100
                            }%`,
                          }}
                          className="pointer-events-none absolute top-1/2 flex size-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-ac-primary-strong bg-ac-surface-elevated text-sm font-medium text-ac-text-strong shadow-sm peer-focus-visible:ring-2 peer-focus-visible:ring-ac-primary-strong peer-focus-visible:ring-offset-2"
                        >
                          {form.needed_people}
                        </div>
                      </div>
                    </div>
                    <div className="bg-ac-border h-[2px] w-full mt-2"></div>
                    {errors.needed_people && (
                      <p className="mt-2 text-sm text-ac-danger">{errors.needed_people}</p>
                    )}
                  </div>
                </section>
              </div>

              <section className="min-w-0 space-y-5 border-t border-ac-border pt-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
                <h2 className="text-xl font-medium text-ac-text-strong">Extra info</h2>

                <div className="flex flex-col gap-2">
                  <div className="flex items-baseline justify-between gap-2">
                    <label htmlFor="event-description" className="block text-lg text-ac-text">
                      Event description
                    </label>
                    <span className="text-xs text-ac-muted tabular-nums">
                      {form.description.length}/2000
                    </span>
                  </div>
                  <Textarea
                    id="event-description"
                    placeholder="Type something..."
                    value={form.description}
                    maxLength={2000}
                    onChange={(event) => {
                      setForm((prev) => ({
                        ...prev,
                        description: event.target.value,
                      }))
                      clearError('description')
                    }}
                    rows={3}
                    invalid={Boolean(errors.description)}
                  />
                  {errors.description && (
                    <p className="text-sm text-ac-danger">{errors.description}</p>
                  )}
                </div>
                <div className="flex flex-col gap-2">
                  <div className="flex items-baseline justify-between gap-2">
                    <label htmlFor="event-image" className="block text-lg text-ac-text">
                      Event images
                    </label>
                    <span className="text-xs text-ac-muted tabular-nums">
                      {galleryItems.length}/{MAX_EVENT_IMAGES}
                    </span>
                  </div>
                  <input
                    type="file"
                    ref={imageInputRef}
                    disabled={isSubmitting || galleryItems.length >= MAX_EVENT_IMAGES}
                    id="event-image"
                    multiple
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="hidden"
                    onChange={handleImageChange}
                  />

                  <div className="relative">
                    {galleryItems.length === 0 ? (
                      <label
                        htmlFor="event-image"
                        className="flex h-56 w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-ac-border-strong bg-ac-surface-elevated text-ac-text transition-colors hover:border-ac-primary-strong hover:bg-ac-hover"
                      >
                        <div className="flex items-center justify-center gap-3 rounded-xl border border-ac-border-strong bg-ac-secondary px-5 py-3 text-base text-ac-text-strong sm:text-lg">
                          <Upload size={20} />
                          <p>Upload images</p>
                        </div>
                        <p className="font-inter px-4 text-center text-[12px] text-ac-muted">
                          Up to {MAX_EVENT_IMAGES} photos · JPG, PNG, WEBP or GIF, 5 MB max each
                        </p>
                      </label>
                    ) : (
                      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                        {galleryItems.map((item, index) => (
                          <div
                            key={item.id}
                            className="group relative aspect-video overflow-hidden rounded-xl border border-ac-border bg-ac-secondary"
                          >
                            <img
                              src={item.previewUrl}
                              alt={`Event photo ${index + 1}`}
                              className="size-full object-cover"
                            />
                            {index === 0 && (
                              <span className="absolute top-1.5 left-1.5 rounded-full bg-ac-surface-elevated/95 px-2 py-0.5 text-[10px] font-semibold text-ac-text-strong shadow-xs">
                                Cover
                              </span>
                            )}
                            {!isSubmitting && (
                              <button
                                type="button"
                                onClick={() => handleRemoveImage(item.id)}
                                aria-label={`Remove photo ${index + 1}`}
                                className="absolute top-1.5 right-1.5 cursor-pointer rounded-full bg-black/60 p-1.5 text-white transition-colors hover:bg-black/85"
                              >
                                <Trash size={14} />
                              </button>
                            )}
                          </div>
                        ))}

                        {galleryItems.length < MAX_EVENT_IMAGES && !isSubmitting && (
                          <label
                            htmlFor="event-image"
                            className="flex aspect-video cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-ac-border-strong bg-ac-surface-elevated text-xs font-medium text-ac-text transition-colors hover:border-ac-primary-strong hover:bg-ac-hover"
                          >
                            <Plus size={20} className="text-ac-primary-strong" aria-hidden="true" />
                            <span>Add photo</span>
                          </label>
                        )}
                      </div>
                    )}

                    {isUploading && (
                      <div
                        role="status"
                        className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 rounded-2xl bg-ac-surface/85 backdrop-blur-xs"
                      >
                        <LoadingSpinner size={36} className="text-ac-primary-strong" />
                        <p className="text-sm font-medium text-ac-text">Updating images...</p>
                      </div>
                    )}
                  </div>
                  {imageError && <p className="text-sm text-ac-danger">{imageError}</p>}
                  <p className="font-inter px-1 pt-4 pb-3 text-sm font-normal text-ac-muted">
                    NOTE: Events can be edited anytime while applications are still open.
                  </p>
                  <div className="flex items-center gap-4 sm:gap-10">
                    <button
                      onClick={handleCancel}
                      type="button"
                      className="w-[37%] cursor-pointer rounded-lg border border-ac-border-strong bg-ac-surface py-4 text-lg text-ac-text transition-colors hover:bg-ac-hover sm:text-xl"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="flex w-[63%] cursor-pointer items-center justify-center gap-2 rounded-lg border border-ac-primary bg-ac-secondary py-4 text-lg text-ac-text-strong font-medium transition-colors hover:border-ac-primary-strong hover:bg-ac-primary-strong hover:text-ac-on-primary disabled:cursor-not-allowed disabled:opacity-60 sm:text-xl"
                    >
                      {isSubmitting ? (
                        <>
                          <LoadingSpinner size={20} />
                          {isEditMode ? 'Saving...' : 'Creating...'}
                        </>
                      ) : isEditMode ? (
                        'Save changes'
                      ) : (
                        'Create event'
                      )}
                    </button>
                  </div>
                  {submitError && <Alert variant="error">{submitError}</Alert>}
                </div>
              </section>
            </form>
            )}
          </div>
        </div>
      </div>
      <ConfirmModal
        isOpen={showDiscardConfirm}
        title="Discard event draft?"
        message="You have unsaved changes. Are you sure you want to leave without creating this event?"
        confirmLabel="Leave page"
        cancelLabel="Keep editing"
        onConfirm={() => {
          setShowDiscardConfirm(false)
          navigate(-1)
        }}
        onCancel={() => setShowDiscardConfirm(false)}
      />
      <CampusLocationPickerModal
        isOpen={isMapPickerOpen}
        initialAddress={form.place}
        onClose={() => setIsMapPickerOpen(false)}
        onSetLocation={(selectedAddress) => {
          setForm((prev) => ({
            ...prev,
            place: selectedAddress,
          }))
          clearError('place')
        }}
      />
    </main>
  )
}
