import { ChevronLeft, Clock3, Clock9, MapPin, Trash, Upload, AlertCircle } from 'lucide-react'
import '../../landing/landing.css'
import { useState, type ChangeEvent, useEffect, useRef, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { createEvent, uploadEventCover } from '../api/events.api'
import type { CreateEventRequest } from '../types/event.types'
import LoadingSpinner from '../../../shared/ui/LoadingSpinner'

export default function CreateEventPage() {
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
  const [image, setImage] = useState<File | null>(null)
  const [imageError, setImageError] = useState('')
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const imageInputRef = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')

  function handleCancel() {
    if (hasUnsavedChanges) {
      const confirmed = window.confirm('You have unsaved changes. Are you sure you want to leave?')

      if (!confirmed) return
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
      const createdEvent = await createEvent(payload)

      let successMessage = 'Your event has been created successfully!'

      if (image) {
        try {
          await uploadEventCover(createdEvent.id, image)
        } catch (error) {
          successMessage = 'Your event was created, but the cover image could not be uploaded.'

          console.error('Failed to upload event cover:', error)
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

    setImage(file)
    setImagePreview(URL.createObjectURL(file))
  }

  function handleRemoveImage() {
    setImage(null)
    setImageError('')
    setImagePreview(null)
    if (imageInputRef.current) {
      imageInputRef.current.value = ''
    }
  }

  useEffect(() => {
    if (!imagePreview) return

    return () => URL.revokeObjectURL(imagePreview)
  }, [imagePreview])

  function clearError(field: string) {
    setErrors((previous) => ({
      ...previous,
      [field]: '',
    }))
  }

  const hasUnsavedChanges =
    form.title !== '' ||
    form.category !== '' ||
    form.place !== '' ||
    form.date !== '' ||
    form.startTime !== '' ||
    form.endTime !== '' ||
    form.needed_people !== 8 ||
    form.description !== '' ||
    image !== null
  return (
    <main className="mx-auto min-h-[calc(100dvh-6rem)] max-w-[1440px] px-2 pb-2 mt-2 ">
      <div className="relative isolate flex h-[98dvh] flex-col overflow-hidden rounded-4xl border border-[#e0d9ee] bg-[#edeaf8] pt-20 pb-2 px-2">
        <div className="hero-rings" aria-hidden="true" />
        <div className="bg-[#f6f5fd]/70 rounded-4xl flex-1 min-h-0 px-2 py-4 flex flex-col gap-4">
          <div className="flex items-center gap-2 px-6 py-1">
            <button
              type="button"
              onClick={handleCancel}
              aria-label="Go back"
              className="cursor-pointer bg-[#e3e0ee] rounded-full"
            >
              <ChevronLeft />
            </button>
            <h1 className="text-2xl">Fill all fields to create the event</h1>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto rounded-4xl bg-[#f9f9fe] p-2">
            <form
              className="grid grid-cols-1 gap-6 p-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]"
              onSubmit={handleSubmit}
            >
              <div className="min-w-0 space-y-6">
                <section className="space-y-5">
                  <h2 className="text-xl font-medium text-[#222222]">General info</h2>
                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    <div className="space-y-2">
                      <label htmlFor="event-title" className="block text-lg  text-[#222222]">
                        Event title<span className="text-red-700 text-[16px]"> *</span>
                      </label>
                      <input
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
                        className={`w-full rounded-lg border border-[#D4D4D4] bg-[#ffffff] px-4 py-3 text-[#333333] outline-none transition-colors focus:border-violet-400  focus:border-2 focus:ring-2 focus:ring-violet-100 ${
                          errors.title
                            ? 'border-red-500'
                            : 'border-[#D4D4D4] focus:border-violet-400'
                        }`}
                      />
                      {errors.title && <p className="text-sm text-red-500">{errors.title}</p>}
                    </div>
                    <div className="space-y-2">
                      <label htmlFor="event-category" className="block text-lg  text-[#222222]">
                        Choose category<span className="text-red-700 text-[16px]"> *</span>
                      </label>
                      <select
                        id="event-category"
                        value={form.category}
                        onChange={(event) => {
                          setForm((prev) => ({
                            ...prev,
                            category: event.target.value,
                          }))
                          clearError('category')
                        }}
                        className={`w-full rounded-lg border border-[#D4D4D4] bg-[#ffffff] px-4 py-3 text-[#333333] outline-none transition-colors focus:border-violet-400  focus:border-2 focus:ring-2 focus:ring-violet-100 ${
                          errors.category
                            ? 'border-red-500'
                            : 'border-[#D4D4D4] focus:border-violet-400'
                        }`}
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
                      </select>
                      {errors.category && <p className="text-sm text-red-500">{errors.category}</p>}
                    </div>
                  </div>
                </section>
                <section className="space-y-5 border-t border-[#D9D9D9] pt-6">
                  <h2 className="text-xl font-medium text-[#222222]">Location and date</h2>

                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    <div className="space-y-2 relative">
                      <label htmlFor="event-place" className="block text-lg">
                        Event location<span className="text-red-700 text-[16px]"> *</span>
                      </label>

                      <input
                        type="text"
                        id="event-place"
                        placeholder="Enter event location"
                        value={form.place}
                        maxLength={200}
                        onChange={(event) => {
                          setForm((prev) => ({
                            ...prev,
                            place: event.target.value,
                          }))
                          clearError('place')
                        }}
                        className={`w-full rounded-lg border border-[#D4D4D4] bg-[#ffffff] px-4 py-3 text-[#333333] outline-none transition-colors focus:border-violet-400  focus:border-2 focus:ring-2 focus:ring-violet-100 ${
                          errors.place
                            ? 'border-red-500'
                            : 'border-[#D4D4D4] focus:border-violet-400'
                        }`}
                      />
                      {errors.place && <p className="text-sm text-red-500">{errors.place}</p>}
                      <MapPin className="absolute top-12 right-4 w-5" />
                    </div>
                    <div className="space-y-2">
                      <label htmlFor="event-date" className="block text-lg">
                        Event date<span className="text-red-700 text-[16px]"> *</span>
                      </label>

                      <input
                        id="event-date"
                        type="date"
                        value={form.date}
                        onChange={(event) => {
                          setForm((previous) => ({
                            ...previous,
                            date: event.target.value,
                          }))
                          clearError('date')
                          clearError('startTime')
                        }}
                        className={`w-full rounded-lg border border-[#D4D4D4] bg-[#ffffff] px-4 py-3 text-[#333333] outline-none transition-colors focus:border-violet-400  focus:border-2 focus:ring-2 focus:ring-violet-100 ${
                          errors.date
                            ? 'border-red-500'
                            : 'border-[#D4D4D4] focus:border-violet-400'
                        }`}
                      />
                      {errors.date && <p className="text-sm text-red-500">{errors.date}</p>}
                    </div>
                    <div className="space-y-2 relative">
                      <label htmlFor="event-start-time" className="block text-lg">
                        Event start time<span className="text-red-700 text-[16px]"> *</span>
                      </label>
                      <input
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
                        className={`[&::-webkit-calendar-picker-indicator]:hidden w-full rounded-lg border border-[#D4D4D4] bg-[#ffffff] px-4 py-3 text-[#333333] outline-none transition-colors focus:border-violet-400  focus:border-2 focus:ring-2 focus:ring-violet-100 ${
                          errors.startTime
                            ? 'border-red-500'
                            : 'border-[#D4D4D4] focus:border-violet-400'
                        }`}
                      />
                      {errors.startTime && (
                        <p className="text-sm text-red-500">{errors.startTime}</p>
                      )}
                      <Clock3 className="absolute top-12 right-4 w-5" />
                    </div>
                    <div className="space-y-2 relative">
                      <label htmlFor="event-end-time" className="block text-lg">
                        Event end time<span className="text-red-700 text-[16px]"> *</span>
                      </label>
                      <input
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
                        className={`[&::-webkit-calendar-picker-indicator]:hidden w-full rounded-lg border border-[#D4D4D4] bg-[#ffffff] px-4 py-3 text-[#333333] outline-none transition-colors focus:border-violet-400  focus:border-2 focus:ring-2 focus:ring-violet-100 ${
                          errors.endTime
                            ? 'border-red-500'
                            : 'border-[#D4D4D4] focus:border-violet-400'
                        }`}
                      />
                      {errors.endTime && <p className="text-sm text-red-500">{errors.endTime}</p>}
                      <Clock9 className="absolute top-12 right-4 w-5" />
                    </div>
                  </div>
                </section>
                {/* <section className="space-y-5 border-t border-[#D9D9D9] pt-6">

              </section> */}
                <section className="space-y-5 border-t border-[#e5e1ed] pt-6">
                  <div>
                    <label
                      htmlFor="event-members"
                      className="block text-lg font-medium text-[#333333]"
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
                                  number <= form.needed_people ? 'bg-[#B7A5E4]' : 'bg-[#ded4f4]'
                                }`}
                              />
                            )
                          })}
                        </div>

                        <input
                          id="event-members"
                          type="range"
                          min={1}
                          max={50}
                          step={1}
                          value={form.needed_people}
                          onChange={(event) =>
                            setForm((previous) => ({
                              ...previous,
                              needed_people: Number(event.target.value),
                            }))
                          }
                          className="peer absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
                        />

                        <div
                          aria-hidden="true"
                          style={{
                            left: `${((form.needed_people - 1) / 49) * 100}%`,
                          }}
                          className="pointer-events-none absolute top-1/2 flex size-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-[#b6a1e7] bg-[#eee7fa] text-sm font-medium text-[#45365b] shadow-sm peer-focus-visible:ring-2 peer-focus-visible:ring-violet-600 peer-focus-visible:ring-offset-2"
                        >
                          {form.needed_people}
                        </div>
                      </div>
                    </div>
                    <div className="bg-[#EFEBF9] h-[2px] w-full mt-2"></div>
                  </div>
                </section>
              </div>

              <section className="min-w-0 space-y-5 border-t border-[#D9D9D9] pt-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
                <h2 className="text-xl font-medium text-[#222222]">Extra info</h2>

                <div className="flex flex-col gap-2">
                  <label htmlFor="event-members" className="block text-lg  text-[#333333]">
                    Event description
                  </label>
                  <textarea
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
                    className={`w-full rounded-lg border border-[#D4D4D4] bg-[#ffffff] px-4 py-3 text-[#333333] outline-none transition-colors focus:border-violet-400  focus:border-2 focus:ring-2 focus:ring-violet-100 ${
                      errors.description
                        ? 'border-red-500'
                        : 'border-[#D4D4D4] focus:border-violet-400'
                    }`}
                  />
                  {errors.description && (
                    <p className="text-sm text-red-500">{errors.description}</p>
                  )}
                </div>
                <div className="flex flex-col gap-2">
                  <label htmlFor="event-members" className="block text-lg  text-[#333333]">
                    Event image
                  </label>
                  <input
                    type="file"
                    ref={imageInputRef}
                    id="event-image"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="hidden"
                    onChange={handleImageChange}
                  />
                  <label
                    htmlFor="event-image"
                    className="relative cursor-pointer w-full h-64 rounded-lg border border-[#D4D4D4] bg-[#ffffff]  text-[#333333] flex items-center justify-center flex-col gap-2"
                  >
                    {imagePreview ? (
                      <img
                        src={imagePreview}
                        alt="Event preview"
                        className="w-full h-full object-cover rounded-lg"
                      />
                    ) : (
                      <>
                        <div className="bg-[#EFEBF9] border border-[#BEB0E8] rounded-md flex items-center justify-center px-5 py-3 text-lg gap-4 text-[#5C5C5C]">
                          <Upload />
                          <p>Upload an image</p>
                        </div>
                        <h5 className="text-[12px] text-[#68687C] font-inter">
                          JPG, PNG, WEBP or GIF, up to 5 MB
                        </h5>
                      </>
                    )}
                    {imagePreview && (
                      <button
                        type="button"
                        onClick={handleRemoveImage}
                        aria-label="Remove image"
                        className="absolute top-3 right-3 cursor-pointer rounded-full bg-black/50 p-2 text-white transition-colors hover:bg-black/80"
                      >
                        <Trash size={20} />
                      </button>
                    )}
                  </label>
                  {imageError && <p className="text-sm text-red-500">{imageError}</p>}
                  <p className="text-[16px] font-normal text-[#202039] font-inter pt-4 pb-3 px-1">
                    NOTE: Events can't be edited. To change something later, cancel and create a new
                    event.
                  </p>
                  <div className=" flex items-center gap-10">
                    <button
                      onClick={handleCancel}
                      type="button"
                      className="cursor-pointer border border-[#A2A2A2] text-[#5C5C5C] text-xl w-[37%] py-4 bg-[#EEEEEE] rounded-lg"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="cursor-pointer border border-[#B4A4E5]
                    text-[#5C5C5C] text-xl w-[63%] py-4
                    bg-[#E2DCF5] rounded-lg
                      flex items-center justify-center gap-2
                      disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      {isSubmitting ? (
                        <>
                          <LoadingSpinner size={5} />
                          Creating...
                        </>
                      ) : (
                        'Create event'
                      )}
                    </button>
                  </div>
                  {submitError && (
                    <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                      <AlertCircle className="size-5 shrink-0" />
                      <p>{submitError}</p>
                    </div>
                  )}
                </div>
              </section>
            </form>
          </div>
        </div>
      </div>
    </main>
  )
}
