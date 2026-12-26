import React, { useState } from 'react';

interface SiteIconProps {
    favicon?: string;
    name: string;
}

// Older versions stored this address, which told Google every site in the library.
const isGoogleService = (url: string) => url.startsWith('https://www.google.com/s2/favicons');

/** The site's own icon, or its initial when there is none. Never asks a third party for it. */
export const SiteIcon = ({ favicon, name }: SiteIconProps) => {
    const [failed, setFailed] = useState(false);
    if (favicon && !failed && !isGoogleService(favicon)) {
        return <img className="card-favicon" src={favicon} alt="" loading="lazy" onError={() => setFailed(true)} />;
    }
    const initial = name.replace(/^www\./, '').charAt(0).toUpperCase();
    return <span className="card-favicon card-favicon-initial" aria-hidden="true">{initial}</span>;
};
