import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useMemo, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import api from '../lib/api.js';
import queryClient from '../lib/queryClient.js';
import useAuth from '../hooks/useAuth.js';
import FormField from './auth/FormField.jsx';
import LocationPicker from './reports/LocationPicker.jsx';

const coordinate = (label, min, max) => z.string()
  .trim()
  .min(1, `${label} is required`)
  .refine((value) => Number.isFinite(Number(value)) && Number(value) >= min && Number(value) <= max, {
    message: `${label} must be between ${min} and ${max}`,
  })
  .transform(Number);

const schema = z.object({
  title: z.string().trim().min(3, 'Add a short report title').max(120),
  description: z.string().trim().min(10, 'Please add at least 10 characters').max(3000),
  category: z.enum(['stray', 'injured', 'lost', 'abandoned', 'aggressive', 'other']),
  urgency: z.enum(['low', 'medium', 'high', 'critical']),
  latitude: coordinate('Latitude', -90, 90),
  longitude: coordinate('Longitude', -180, 180),
  address: z.string().trim().max(300),
  breed: z.string().trim().max(80),
  color: z.string().trim().max(80),
  ageEstimate: z.string().trim().max(40),
  condition: z.string().trim().max(200),
  isPublicLocation: z.boolean(),
});

const maxImageCount = 5;
const maxImageBytes = 5 * 1024 * 1024;

function getErrorMessage(error) {
  return error.response?.data?.error?.message || 'We could not submit this report. Please try again.';
}

export default function ReportDog() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [images, setImages] = useState([]);
  const [formError, setFormError] = useState('');
  const [imageError, setImageError] = useState('');
  const [locationError, setLocationError] = useState('');
  const imagePreviews = useMemo(
    () => images.map((file) => ({ file, url: URL.createObjectURL(file) })),
    [images],
  );
  useEffect(
    () => () => imagePreviews.forEach(({ url }) => URL.revokeObjectURL(url)),
    [imagePreviews],
  );
  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      title: '',
      description: '',
      category: 'stray',
      urgency: 'medium',
      latitude: '',
      longitude: '',
      address: '',
      breed: '',
      color: '',
      ageEstimate: '',
      condition: '',
      isPublicLocation: true,
    },
  });

  const latitudeValue = useWatch({ control, name: 'latitude' });
  const longitudeValue = useWatch({ control, name: 'longitude' });
  const latitude = latitudeValue !== '' && Number.isFinite(Number(latitudeValue))
    ? Number(latitudeValue)
    : null;
  const longitude = longitudeValue !== '' && Number.isFinite(Number(longitudeValue))
    ? Number(longitudeValue)
    : null;

  function updateCoordinates(nextLatitude, nextLongitude) {
    setValue('latitude', String(nextLatitude), { shouldValidate: true, shouldDirty: true });
    setValue('longitude', String(nextLongitude), { shouldValidate: true, shouldDirty: true });
    setLocationError('');
  }

  function useCurrentLocation() {
    setLocationError('');
    if (!navigator.geolocation) {
      setLocationError('Location access is not available in this browser.');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      ({ coords }) => updateCoordinates(coords.latitude, coords.longitude),
      () => setLocationError('Could not get your location. You can enter coordinates or select a point on the map.'),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  }

  function handleImageSelection(event) {
    setImageError('');
    const selected = Array.from(event.target.files || []);
    if (selected.length > maxImageCount) {
      setImageError('Choose no more than 5 photos.');
      event.target.value = '';
      return;
    }
    if (selected.some((file) => file.size > maxImageBytes)) {
      setImageError('Each photo must be 5 MB or smaller.');
      event.target.value = '';
      return;
    }
    setImages(selected);
  }

  async function onSubmit(values) {
    setFormError('');
    setImageError('');
    try {
      const { latitude: reportLatitude, longitude: reportLongitude, breed, color, ageEstimate, condition, ...details } = values;
      const response = await api.post('/reports', {
        ...details,
        location: {
          type: 'Point',
          coordinates: [reportLongitude, reportLatitude],
        },
        animalDetails: { breed, color, ageEstimate, condition },
      });
      const report = response.data.data.report;

      if (images.length > 0) {
        const formData = new FormData();
        images.forEach((image) => formData.append('images', image));
        try {
          await api.post(`/reports/${report._id}/images`, formData);
        } catch (error) {
          await queryClient.invalidateQueries({ queryKey: ['reports'] });
          navigate(`/reports/${report._id}`, {
            state: {
              notice: `Your report was submitted, but the photos could not be uploaded: ${getErrorMessage(error)}`,
            },
          });
          return;
        }
      }

      await queryClient.invalidateQueries({ queryKey: ['reports'] });
      navigate(`/reports/${report._id}`, {
        state: { notice: 'Your report has been submitted. Thank you for helping.' },
      });
    } catch (error) {
      setFormError(getErrorMessage(error));
    }
  }

  return (
    <section className="page-section report-form-page">
      <header className="page-heading">
        <p className="eyebrow">Help starts with a report</p>
        <h1>Tell us about a dog who needs help.</h1>
        <p>Share what you saw and where. A local rescue volunteer can follow up.</p>
      </header>

      <form className="report-form" onSubmit={handleSubmit(onSubmit)} noValidate>
        {formError && <p className="form-alert" role="alert">{formError}</p>}

        <section className="form-section">
          <div className="form-section-heading">
            <span className="section-number">01</span>
            <div><h2>What happened?</h2><p>Share the most useful details you know.</p></div>
          </div>
          <div className="form-grid">
            <FormField
              id="title"
              label="Report title"
              placeholder="For example: Injured dog near the market"
              error={errors.title?.message}
              {...register('title')}
            />
            <label className="form-field">
              <span>Type of concern</span>
              <select aria-invalid={Boolean(errors.category)} {...register('category')}>
                <option value="stray">Stray dog</option>
                <option value="injured">Injured dog</option>
                <option value="lost">Lost dog</option>
                <option value="abandoned">Abandoned dog</option>
                <option value="aggressive">Safety concern</option>
                <option value="other">Other concern</option>
              </select>
              {errors.category && <span className="field-error">{errors.category.message}</span>}
            </label>
            <label className="form-field">
              <span>Urgency</span>
              <select aria-invalid={Boolean(errors.urgency)} {...register('urgency')}>
                <option value="low">Low — safe, not urgent</option>
                <option value="medium">Medium — needs attention</option>
                <option value="high">High — needs help soon</option>
                <option value="critical">Critical — immediate danger</option>
              </select>
              {errors.urgency && <span className="field-error">{errors.urgency.message}</span>}
            </label>
            <label className="form-field form-field-full">
              <span>What did you observe?</span>
              <textarea
                rows="5"
                placeholder="Describe the dog's condition, behavior, and anything that might help a volunteer find them."
                aria-invalid={Boolean(errors.description)}
                {...register('description')}
              />
              {errors.description && <span className="field-error">{errors.description.message}</span>}
            </label>
          </div>
        </section>

        <section className="form-section">
          <div className="form-section-heading">
            <span className="section-number">02</span>
            <div><h2>Where was the dog?</h2><p>Pin the last known location. Exact coordinates are hidden from public viewers.</p></div>
          </div>
          <button className="button button-secondary location-button" type="button" onClick={useCurrentLocation}>
            Use my current location
          </button>
          {locationError && <p className="form-alert" role="alert">{locationError}</p>}
          <LocationPicker
            latitude={latitude}
            longitude={longitude}
            onChange={updateCoordinates}
          />
          <div className="form-grid coordinate-grid">
            <FormField
              id="latitude"
              label="Latitude"
              type="number"
              step="any"
              placeholder="e.g. 12.9716"
              error={errors.latitude?.message}
              {...register('latitude')}
            />
            <FormField
              id="longitude"
              label="Longitude"
              type="number"
              step="any"
              placeholder="e.g. 77.5946"
              error={errors.longitude?.message}
              {...register('longitude')}
            />
            <FormField
              id="address"
              label="Nearby address or landmark"
              placeholder="Street, neighborhood, or landmark"
              error={errors.address?.message}
              {...register('address')}
            />
          </div>
          <label className="checkbox-field">
            <input type="checkbox" {...register('isPublicLocation')} />
            <span>Allow approximate location to appear in public reports</span>
          </label>
        </section>

        <section className="form-section">
          <div className="form-section-heading">
            <span className="section-number">03</span>
            <div><h2>About the dog</h2><p>These details are optional, but can help identify the animal.</p></div>
          </div>
          <div className="form-grid">
            <FormField id="breed" label="Breed or type" placeholder="If known" {...register('breed')} />
            <FormField id="color" label="Color and markings" placeholder="For example: brown with white paws" {...register('color')} />
            <FormField id="ageEstimate" label="Approximate age" placeholder="Puppy, adult, senior…" {...register('ageEstimate')} />
            <FormField id="condition" label="Visible condition" placeholder="For example: limping, alert, underweight" {...register('condition')} />
          </div>
        </section>

        <section className="form-section">
          <div className="form-section-heading">
            <span className="section-number">04</span>
            <div><h2>Add photos</h2><p>Up to 5 clear photos, 5 MB each. Photos are resized and metadata is removed.</p></div>
          </div>
          {user ? (
            <>
              <label className="upload-dropzone">
                <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={handleImageSelection} />
                <span className="upload-icon" aria-hidden="true">＋</span>
                <strong>Choose photos</strong>
                <span>JPEG, PNG or WebP</span>
              </label>
              {imageError && <p className="form-alert" role="alert">{imageError}</p>}
              {!!imagePreviews.length && (
                <div className="image-preview-grid">
                  {imagePreviews.map(({ file, url }, index) => (
                    <figure key={`${file.name}-${file.lastModified}`}>
                      <img src={url} alt={`Selected report photo ${index + 1}`} />
                      <figcaption>{file.name}</figcaption>
                    </figure>
                  ))}
                </div>
              )}
            </>
          ) : (
            <p className="upload-signin-note">
              <a href="/login">Sign in</a> to attach photos. You can still submit a report without an account.
            </p>
          )}
        </section>

        {!user && (
          <p className="anonymous-note">
            You’re submitting anonymously. Sign in if you want to track this report from your account.
          </p>
        )}
        <div className="report-submit-row">
          <p>By submitting, you confirm this information is accurate to the best of your knowledge.</p>
          <button className="button button-primary" type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Submitting report…' : 'Submit report'}
          </button>
        </div>
      </form>
    </section>
  );
}
