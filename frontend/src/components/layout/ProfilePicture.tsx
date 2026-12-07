import { useEffect, useState } from 'react';
import { apiRequest } from '../../lib/api/client';

type ProfilePictureProps = {
  name: string | null | undefined;
  version: string | null | undefined;
  className?: string;
  previewUrl?: string | null;
};

export const ProfilePicture = ({ name, version, className = '', previewUrl }: ProfilePictureProps) => {
  const [loaded, setLoaded] = useState<{ version: string; url: string } | null>(null);

  useEffect(() => {
    if (!version) return;
    let active = true;
    let objectUrl: string | null = null;

    void apiRequest<Blob>('/auth/profile-picture', { auth: true, responseType: 'blob' })
      .then((image) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(image);
        setLoaded({ version, url: objectUrl });
      })
      .catch(() => {
        if (active) setLoaded(null);
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [version]);

  const source = previewUrl ?? (loaded && loaded.version === version ? loaded.url : null);
  const initial = name?.trim().charAt(0).toLocaleUpperCase() || 'R';

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-line bg-relay-pale font-semibold text-relay-deep ${className}`}
      aria-hidden="true"
    >
      {source ? <img src={source} alt="" className="h-full w-full object-cover" /> : initial}
    </span>
  );
};
