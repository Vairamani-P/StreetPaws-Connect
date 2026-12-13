import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import api from '../../lib/api.js';
import useAuth from '../../hooks/useAuth.js';

const serviceAreasSchema = z.string().transform((value) =>
  value.split(/[,\n]/).map((area) => area.trim()).filter(Boolean),
).pipe(z.array(z.string().min(2, 'Each service area needs at least 2 characters').max(100)).max(20, 'Add no more than 20 service areas'));

const schema = z.object({
  isAvailable: z.boolean(),
  serviceAreas: serviceAreasSchema,
  bio: z.string().trim().max(500),
});

export default function VolunteerProfile() {
  const { user, refreshUser } = useAuth();
  const profile = user.volunteerProfile || {};
  const [formError, setFormError] = useState('');
  const [saved, setSaved] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      isAvailable: profile.isAvailable ?? false,
      serviceAreas: (profile.serviceAreas || []).join(', '),
      bio: profile.bio || '',
    },
  });

  async function onSubmit(values) {
    setFormError('');
    setSaved(false);
    try {
      const { data } = await api.patch('/volunteers/me/profile', values);
      await refreshUser();
      setSaved(true);
      return data;
    } catch (error) {
      setFormError(error.response?.data?.error?.message || 'We could not update your volunteer profile.');
    }
  }

  return (
    <section className="volunteer-profile-card">
      <div className="volunteer-card-heading">
        <div>
          <p className="eyebrow">Volunteer profile</p>
          <h2>{user.name}</h2>
          <p>{user.email}</p>
        </div>
        <span className={`availability-pill ${profile.isAvailable ? 'is-available' : ''}`}>
          <span aria-hidden="true">●</span> {profile.isAvailable ? 'Available' : 'Not available'}
        </span>
      </div>
      <form className="volunteer-profile-form" onSubmit={handleSubmit(onSubmit)} noValidate>
        {formError && <p className="form-alert" role="alert">{formError}</p>}
        {saved && <p className="inline-notice" role="status">Your volunteer profile was updated.</p>}
        <label className="checkbox-field availability-toggle">
          <input type="checkbox" {...register('isAvailable')} />
          <span>Accept new report assignments</span>
        </label>
        <label className="form-field">
          <span>Service areas</span>
          <textarea
            rows="2"
            placeholder="Add neighborhoods separated by commas"
            aria-invalid={Boolean(errors.serviceAreas)}
            {...register('serviceAreas')}
          />
          {errors.serviceAreas && <span className="field-error">{errors.serviceAreas.message}</span>}
          <span className="field-hint">Up to 20 neighborhoods or service areas.</span>
        </label>
        <label className="form-field">
          <span>Short introduction</span>
          <textarea
            rows="3"
            placeholder="Tell the community a little about your rescue experience."
            aria-invalid={Boolean(errors.bio)}
            {...register('bio')}
          />
          {errors.bio && <span className="field-error">{errors.bio.message}</span>}
        </label>
        <button className="button button-primary" type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Saving…' : 'Save volunteer profile'}
        </button>
      </form>
    </section>
  );
}
