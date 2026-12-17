import { ChevronLeft, MapPin, Trash, Upload } from 'lucide-react'
import '../../landing/landing.css'
import { useState, type ChangeEvent, useEffect, useRef, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router'
import {
  createEvent,
  deleteEventCover,
  getEventDetails,
  updateEvent,
  uploadEventCover,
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
  const [existingCoverUrl, setExistingCoverUrl] = useState<string | null>(null)
  const [coverRemoved, setCoverRemoved] = useState(false)
  const [isLoadingEvent, setIsLoadingEvent] = useState(isEditMode)
  const [loadEventError, setLoadEventError] = useState('')
  const [image, setImage] = useState<File | null>(null)
  const [imageError, setImageError] = useState('')
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const imageInputRef = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [isImageLoading, setIsImageLoading] = useState(false)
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
        const cover = resolveImageUrl(details.cover_image_url) ?? null
        setExistingCoverUrl(cover)
        setImagePreview(cover)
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

        if (image) {
          setIsUploading(true)
          try {
            await uploadEventCover(eventId, image)
          } catch (error) {
            console.error('Failed to upload event cover:', error)
            showToast({
              message: 'Event updated, but the new cover image could not be uploaded.',
              variant: 'info',
            })
          } finally {
            setIsUploading(false)
          }
        } else if (coverRemoved && existingCoverUrl) {
          try {
            await deleteEventCover(eventId)
          } catch (error) {
            console.error('Failed to remove event cover:', error)
          }
        }

        showToast({ message: 'Event updated successfully!', variant: 'success' })
        navigate(`/events/${eventId}`, { replace: true })
        return
      }

      const createdEvent = await createEvent(payload)

      let successMessage = 'Your event has been created successfully!'

      if (image) {
        setIsUploading(true)
        try {
          await uploadEventCover(createdEvent.id, image)
        } catch (error) {
          successMessage = 'Your event was created, but the cover image could not be uploaded.'

          console.error('Failed to upload event cover:', error)
        } finally {
          setIsUploading(false)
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
    const file = event.target.files?.[0]

    if (!file) return

    setImageError('')

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']

    if (!allowedTypes.includes(file.type)) {
      setImageError('Only JPG, PNG, WEBP and GIF images are allowed.')
      event.target.value = ''
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setImageError('Image size must not exceed 5 MB.')
      event.target.value = ''
      return
    }
    setIsImageLoading(true)
    setCoverRemoved(false)
    setImage(file)
    setImagePreview(URL.createObjectURL(file))
  }

  function handleRemoveImage() {
    setIsImageLoading(false)
    setImage(null)
    setImageError('')
    setImagePreview(null)
    setCoverRemoved(true)
    if (imageInputRef.current) {
      imageInputRef.current.value = ''
    }
  }

  useEffect(() => {
    if (!imagePreview || !imagePreview.startsWith('blob:')) return

    return () => URL.revokeObjectURL(imagePreview)
  }, [imagePreview])

  function clearError(field: string) {
    setErrors((previous) => ({
      ...previous,
      [field]: '',
    }))
  }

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
            image !== null ||
            coverRemoved),
      )
    : form.title !== '' ||
      form.category !== '' ||
      form.place !== '' ||
      form.date !== '' ||
      form.startTime !== '' ||
      form.endTime !== '' ||
      form.needed_people !== 8 ||
      form.description !== '' ||
      image !== null
  return (
    <main className="mt-2 min-h-[calc(100dvh-6rem)] w-full px-2 pb-2">
      <div className="relative isolate flex h-[98dvh] flex-col overflow-hidden rounded-4xl border border-[#e0d9ee] bg-ac-background pt-20 pb-2 px-2">
        <div className="hero-rings" aria-hidden="true" />
        <div className="bg-[#f6f5fd]/70 rounded-4xl flex-1 min-h-0 px-2 py-4 flex flex-col gap-4">
          <div className="flex items-center gap-2 px-6 py-1">
            <button
              type="button"
              onClick={handleCancel}
              aria-label="Go back"
              className="cursor-pointer bg-[#e3e0ee] rounded-full p-1 transition-colors hover:bg-[#d7d1e8]"
            >
              <ChevronLeft />
            </button>
            <h1 className="text-2xl">
              {isEditMode ? 'Edit event details' : 'Fill all fields to create the event'}
            </h1>
          </div>
          <div className="custom-scrollbar min-h-0 flex-1 overflow-y-auto rounded-4xl bg-ac-surface p-2">
            {isLoadingEvent ? (
              <div className="flex h-full flex-col items-center justify-center gap-3 py-16">
                <LoadingSpinner size={34} className="text-[#9281C4]" />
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
                  <h2 className="text-xl font-medium text-[#222222]">General info</h2>
                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    <div className="space-y-2">
                      <div className="flex items-baseline justify-between gap-2">
                        <label htmlFor="event-title" className="block text-lg text-[#222222]">
                          Event title<span className="text-red-700 text-[16px]"> *</span>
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
                      <label htmlFor="event-category" className="block text-lg  text-[#222222]">
                        Choose category<span className="text-red-700 text-[16px]"> *</span>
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
                <section className="space-y-5 border-t border-[#D9D9D9] pt-6">
                  <h2 className="text-xl font-medium text-[#222222]">Location and date</h2>

                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    <div className="space-y-2">
                      <label htmlFor="event-place" className="block text-lg">
                        Event location<span className="text-red-700 text-[16px]"> *</span>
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
                          className="absolute top-1/2 right-2.5 grid size-8 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-[#efeaf9] text-[#584189] transition-colors hover:bg-[#ded4f5]"
                        >
                          <MapPin size={18} aria-hidden="true" />
                        </button>
                      </div>
                      {errors.place && <p className="text-sm text-ac-danger">{errors.place}</p>}
                    </div>
                    <div className="space-y-2">
                      <label htmlFor="event-date" className="block text-lg">
                        Event date<span className="text-red-700 text-[16px]"> *</span>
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
                      <label htmlFor="event-start-time" className="block text-lg">
                        Event start time<span className="text-red-700 text-[16px]"> *</span>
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
                      <label htmlFor="event-end-time" className="block text-lg">
                        Event end time<span className="text-red-700 text-[16px]"> *</span>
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
                      className="block text-lg font-medium text-ac-text"
                    >
                      Event max members<span className="text-red-700 text-[16px]"> *</span>
                    </label>
                    <p className="mt-1 text-sm text-[#969696]">Drag to select the number</p>
                  </div>
                  <div>
                    <div className="bg-[#EFEBF9] h-[2px] w-full mb-2"></div>
                    <div className="rounded-2xl bg-[#EFEBF9] px-5 py-3 ">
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
                                  number <= form.needed_people ? 'bg-ac-primary' : 'bg-[#ded4f4]'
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
                          className="pointer-events-none absolute top-1/2 flex size-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-[#b6a1e7] bg-[#eee7fa] text-sm font-medium text-[#45365b] shadow-sm peer-focus-visible:ring-2 peer-focus-visible:ring-violet-600 peer-focus-visible:ring-offset-2"
                        >
                          {form.needed_people}
                        </div>
                      </div>
                    </div>
                    <div className="bg-[#EFEBF9] h-[2px] w-full mt-2"></div>
                    {errors.needed_people && (
                      <p className="mt-2 text-sm text-ac-danger">{errors.needed_people}</p>
                    )}
                  </div>
                </section>
              </div>

              <section className="min-w-0 space-y-5 border-t border-[#D9D9D9] pt-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
                <h2 className="text-xl font-medium text-[#222222]">Extra info</h2>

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
                  <label htmlFor="event-image" className="block text-lg text-ac-text">
                    Event image
                  </label>
                  <input
                    type="file"
                    ref={imageInputRef}
                    disabled={isSubmitting}
                    id="event-image"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="hidden"
                    onChange={handleImageChange}
                  />
                  <div className="relative h-64 w-full">
                    <label
                      htmlFor="event-image"
                      className="flex h-full w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-[#D4D4D4] bg-[#ffffff] text-ac-text transition-colors hover:border-[#BEB0E8]"
                    >
                      {imagePreview ? (
                        <img
                          src={imagePreview}
                          onLoad={() => setIsImageLoading(false)}
                          alt="Event preview"
                          className="h-full w-full rounded-lg object-cover"
                          onError={() => {
                            setIsImageLoading(false)
                            setImageError('Failed to load image preview.')
                          }}
                        />
                      ) : (
                        <>
                          <div className="flex items-center justify-center gap-4 rounded-md border border-[#BEB0E8] bg-[#EFEBF9] px-5 py-3 text-lg text-[#5C5C5C]">
                            <Upload />
                            <p>Upload an image</p>
                          </div>
                          <h5 className="font-inter text-[12px] text-ac-muted">
                            JPG, PNG, WEBP or GIF, up to 5 MB
                          </h5>
                        </>
                      )}
                      {(isUploading || isImageLoading) && (
                        <div
                          role="status"
                          className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 rounded-lg bg-white/80"
                        >
                          <LoadingSpinner size={36} className="text-ac-primary" />

                          <p className="text-sm font-medium text-ac-text">
                            {isUploading ? 'Uploading image...' : 'Loading image...'}
                          </p>
                        </div>
                      )}
                    </label>
                    {imagePreview && !isSubmitting && (
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={handleRemoveImage}
                        aria-label="Remove image"
                        className="absolute top-3 right-3 z-20 cursor-pointer rounded-full bg-black/55 p-2 text-white transition-colors hover:bg-black/80"
                      >
                        <Trash size={20} />
                      </button>
                    )}
                  </div>
                  {imageError && <p className="text-sm text-ac-danger">{imageError}</p>}
                  <p className="font-inter px-1 pt-4 pb-3 text-sm font-normal text-[#4b4757]">
                    NOTE: Events can be edited anytime while applications are still open.
                  </p>
                  <div className="flex items-center gap-4 sm:gap-10">
                    <button
                      onClick={handleCancel}
                      type="button"
                      className="w-[37%] cursor-pointer rounded-lg border border-[#A2A2A2] bg-[#EEEEEE] py-4 text-lg text-[#5C5C5C] transition-colors hover:bg-[#E2E2E2] sm:text-xl"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="flex w-[63%] cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#B4A4E5] bg-[#E2DCF5] py-4 text-lg text-[#442477] font-medium transition-colors hover:bg-[#D5CBF0] disabled:cursor-not-allowed disabled:opacity-60 sm:text-xl"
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
