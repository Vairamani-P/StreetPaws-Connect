import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import api from '../lib/api.js';
import useAuth from '../hooks/useAuth.js';
import { useReport, getApiErrorMessage } from '../hooks/useReports.js';
import ErrorState from '../components/common/ErrorState.jsx';
import Loading from '../components/common/Loading.jsx';
import ReportGallery from '../components/reports/ReportGallery.jsx';
import ReportLocationMap from '../components/reports/ReportLocationMap.jsx';
import StatusBadge from '../components/reports/StatusBadge.jsx';
import StatusTimeline from '../components/reports/StatusTimeline.jsx';

const categoryLabels = {
  stray: 'Stray dog',
  injured: 'Injured dog',
  lost: 'Lost dog',
  abandoned: 'Abandoned dog',
  aggressive: 'Safety concern',
  other: 'Other concern',
};

function formatDate(value) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

export default function ReportDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const location = useLocation();
  const queryClient = useQueryClient();
  const { data, isPending, isError, error, refetch } = useReport(id);
  const [selectedImages, setSelectedImages] = useState([]);
  const [uploadError, setUploadError] = useState('');
  const uploadMutation = useMutation({
    mutationFn: async (images) => {
      const body = new FormData();
      images.forEach((image) => body.append('images', image));
      return api.post(`/reports/${id}/images`, body);
    },
    onSuccess: async () => {
      setSelectedImages([]);
      setUploadError('');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['reports', 'detail', id] }),
        queryClient.invalidateQueries({ queryKey: ['reports'] }),
      ]);
    },
    onError: (uploadFailure) => setUploadError(getApiErrorMessage(uploadFailure)),
  });

  if (isPending) return <Loading label="Loading report details" />;
  if (isError) return <ErrorState message={getApiErrorMessage(error)} onRetry={refetch} />;

  const { report, history } = data;
 const isOwner = user && report.reporter?.toString() === user._id;
  const canManageImages = user?.role === 'admin' || isOwner;
  const remainingImageSlots = Math.max(0, 5 - (report.images?.length || 0));
  const coordinates = report.location?.coordinates;

  function chooseImages(event) {
    const images = Array.from(event.target.files || []);
    setUploadError('');
    if (images.length > remainingImageSlots) {
      setUploadError(`You can add up to ${remainingImageSlots} more photo(s).`);
      event.target.value = '';
      return;
    }
    if (images.some((image) => image.size > 5 * 1024 * 1024)) {
      setUploadError('Each photo must be 5 MB or smaller.');
      event.target.value = '';
      return;
    }
    setSelectedImages(images);
  }

  return (
    <article className="page-section report-detail-page">
      <Link className="back-link" to="/reports">← Back to reports</Link>
      {location.state?.notice && <p className="inline-notice" role="status">{location.state.notice}</p>}
      <header className="detail-heading">
        <div>
          <p className="eyebrow">{categoryLabels[report.category] || report.category}</p>
          <h1>{report.title}</h1>
          <p className="detail-date">Submitted {formatDate(report.createdAt)}</p>
        </div>
        <StatusBadge status={report.status} />
      </header>

      <div className="detail-layout">
        <div className="detail-main">
          <section className="detail-card">
            <div className="detail-section-title"><span>01</span><h2>What was observed</h2></div>
            <p className="detail-description">{report.description}</p>
            {report.animalDetails && Object.values(report.animalDetails).some(Boolean) && (
              <dl className="animal-details">
                {report.animalDetails.breed && <div><dt>Breed or type</dt><dd>{report.animalDetails.breed}</dd></div>}
                {report.animalDetails.color && <div><dt>Color</dt><dd>{report.animalDetails.color}</dd></div>}
                {report.animalDetails.ageEstimate && <div><dt>Approximate age</dt><dd>{report.animalDetails.ageEstimate}</dd></div>}
                {report.animalDetails.condition && <div><dt>Condition</dt><dd>{report.animalDetails.condition}</dd></div>}
              </dl>
            )}
          </section>

          <section className="detail-card">
            <div className="detail-section-title"><span>02</span><h2>Photos</h2></div>
            <ReportGallery images={report.images || []} />
            {canManageImages && remainingImageSlots > 0 && (
              <div className="detail-upload">
                <label className="button button-secondary">
                  Add photos
                  <input
                    className="visually-hidden"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    onChange={chooseImages}
                  />
                </label>
                {!!selectedImages.length && (
                  <>
                    <span>{selectedImages.length} photo(s) selected</span>
                    <button
                      className="button button-primary button-small"
                      type="button"
                      disabled={uploadMutation.isPending}
                      onClick={() => uploadMutation.mutate(selectedImages)}
                    >
                      {uploadMutation.isPending ? 'Uploading…' : 'Upload'}
                    </button>
                  </>
                )}
              </div>
            )}
            {uploadError && <p className="form-alert" role="alert">{uploadError}</p>}
          </section>

          <section className="detail-card">
            <div className="detail-section-title"><span>03</span><h2>Status updates</h2></div>
            <StatusTimeline history={history} />
          </section>
        </div>

        <aside className="detail-sidebar">
          <section className="detail-card report-summary">
            <h2>Report summary</h2>
            <div className="summary-row">
              <span>Urgency</span>
              <strong className={`urgency-label urgency-${report.urgency}`}>{report.urgency}</strong>
            </div>
            <div className="summary-row">
              <span>Category</span>
              <strong>{categoryLabels[report.category] || report.category}</strong>
            </div>
            {report.address && <div className="summary-row"><span>Nearby</span><strong>{report.address}</strong></div>}
          </section>
          <section className="detail-card detail-map-card">
            <div className="detail-section-title"><span>04</span><h2>Last known location</h2></div>
            <ReportLocationMap location={report.location} />
            {coordinates && <p className="map-coordinate-note">Map pin is approximate for public viewers.</p>}
          </section>
          <Link className="button button-primary button-wide" to="/report">Report another dog</Link>
        </aside>
      </div>
    </article>
  );
}
