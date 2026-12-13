export default function ReportGallery({ images = [] }) {
  if (!images.length) {
    return <div className="gallery-empty">No photos have been added to this report.</div>;
  }

  return (
    <div className="report-gallery">
      {images.map((image) => (
        <a
          href={image.url}
          key={image.publicId || image.url}
          target="_blank"
          rel="noreferrer"
          aria-label={`Open photo: ${image.altText || 'reported dog'}`}
        >
          <img src={image.url} alt={image.altText || 'Photo attached to dog incident report'} loading="lazy" />
        </a>
      ))}
    </div>
  );
}
