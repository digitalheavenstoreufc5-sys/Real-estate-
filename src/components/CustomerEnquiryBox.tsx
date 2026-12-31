'use client';

import { useState } from 'react';
import { buildEnquiryMessage, buildWhatsAppUrl, normalizeWhatsAppNumber } from '@/lib/whatsapp';
import { safeReelUrl } from '@/lib/reel';
import { formatArea, formatCompactINR, locationForMessage, toNumber } from '@/lib/format';
import type { MessageProperty } from '@/lib/whatsapp';

export default function CustomerEnquiryBox({
  property,
  whatsappNumber,
  reelUrl,
}: {
  property: MessageProperty;
  whatsappNumber: string;
  reelUrl?: string | null;
}) {
  const [note, setNote] = useState('');
  const message = buildEnquiryMessage(property, note.trim() || undefined);
  const url = buildWhatsAppUrl(whatsappNumber, message);
  const callNumber = normalizeWhatsAppNumber(whatsappNumber);
  const reel = safeReelUrl(reelUrl);

  return (
    <div className="card p-5 sm:p-6" data-testid="enquiry-box">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-lg font-extrabold text-stone-900">Enquire on WhatsApp</h3>
        <span className="chip bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200">Direct Enquiry</span>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-stone-600">
        Your message will be pre-filled with the Property ID, property type, location, price and area.
      </p>

      <div className="mt-4 space-y-1.5 rounded-xl bg-sand-100 p-3 text-xs text-stone-700">
        <p><span className="font-semibold">ID:</span> {property.property_code}</p>
        <p><span className="font-semibold">Location:</span> {locationForMessage(property)}</p>
        <p><span className="font-semibold">Price:</span> {property.price_on_request ? 'Price on request' : (toNumber(property.price) !== null ? `${formatCompactINR(property.price)}${property.listing_type === 'rent' ? '/month' : ''}` : 'Contact for price')}</p>
        <p><span className="font-semibold">Area:</span> {formatArea(property.area_sqft, property.area_type) || 'Not specified in listing'}</p>
      </div>

      <label htmlFor="customer-note" className="label mt-4 normal-case text-stone-700">
        Your enquiry message (optional custom note)
      </label>
      <textarea
        id="customer-note"
        name="customer_note"
        rows={3}
        className="input text-xs"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="e.g. I am looking for a 2 BHK for my family. Is a site visit possible on Sunday?"
      />

      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="btn mt-4 w-full bg-[#25D366] px-4 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#1fb857]"
        data-testid="detail-whatsapp-enquiry"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden="true">
          <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2zm.01 18.15c-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.264 8.264 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24 2.2 0 4.27.86 5.82 2.42a8.183 8.183 0 0 1 2.41 5.83c0 4.54-3.7 8.23-8.23 8.23zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.12-.17.25-.64.81-.78.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.02-.38.11-.51.11-.11.25-.29.37-.43.12-.14.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.41-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.22.25-.86.85-.86 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.14-1.18-.05-.1-.23-.16-.48-.29z" />
        </svg>
        Send Enquiry on WhatsApp
      </a>

      <div className="mt-3 flex gap-2">
        {callNumber.length >= 8 && callNumber.length <= 15 ? <a className="btn-secondary btn-md flex-1" href={`tel:+${callNumber}`} data-testid="detail-call">Call</a> : null}
        {reel ? <a className="btn-secondary btn-md flex-1" href={reel} target="_blank" rel="noopener noreferrer" data-testid="detail-reel">▶ Watch reel · {property.property_code}</a> : null}
      </div>
      <details className="mt-4">
        <summary className="cursor-pointer text-xs font-semibold text-stone-500">Preview message text</summary>
        <pre className="mt-2 overflow-x-auto rounded-xl bg-stone-50 p-3 text-[11px] leading-relaxed whitespace-pre-wrap text-stone-700" data-testid="wa-message-preview">
          {message}
        </pre>
      </details>
    </div>
  );
}
