import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { getDeliveryRoute } from '../../api/endpoints';
import BottomNav from '../../components/BottomNav';

export default function DeliveryRoute() {
  const { t } = useTranslation();
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));

  const { data, isLoading } = useQuery({
    queryKey: ['delivery-route', date],
    queryFn: () => getDeliveryRoute(date).then(r => r.data),
  });

  return (
    <div className="page">
      <div className="page-header"><h2>🗺️ {t('deliveryRoute')}</h2></div>
      <div className="page-content">
        <div className="form-group">
          <label className="form-label">{t('date')}</label>
          <input className="form-input" type="date" value={date} onChange={e => setDate(e.target.value)} />
        </div>

        {isLoading && <div className="spinner-wrap"><div className="spinner" /></div>}

        {data && (
          <>
            {data.destinations?.length === 0 ? (
              <div className="card"><p>No deliveries scheduled for {date}.</p></div>
            ) : (
              <>
                {data.mapsUrl && (
                  <a id="open-maps-btn" href={data.mapsUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary mb-16">
                    🗺️ {t('openRoute')} in Google Maps
                  </a>
                )}

                <h3 className="mb-8">Stops ({data.destinations?.length})</h3>
                {data.destinations?.map((dest, i) => (
                  <div key={i} className="customer-stop">
                    <div className="stop-number">{i + 1}</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600 }}>{dest.name || 'Customer'}</div>
                      <p>{dest.text}</p>
                    </div>
                    <a href={`https://wa.me/${dest.phone?.replace(/\D/g,'')}`}
                      target="_blank" rel="noopener noreferrer"
                      className="btn btn-whatsapp btn-sm" style={{ width: 'auto' }}>
                      WhatsApp
                    </a>
                  </div>
                ))}
              </>
            )}
          </>
        )}
      </div>
      <BottomNav />
    </div>
  );
}
