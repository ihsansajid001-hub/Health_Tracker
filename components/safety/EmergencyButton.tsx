'use client';

import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Phone, X, AlertTriangle } from 'lucide-react';

export default function EmergencyButton() {
  const [showModal, setShowModal] = useState(false);

  return (
    <>
      <button type="button" onClick={() => setShowModal(true)} className="flex w-full items-center gap-3.5 border-t border-line px-6 py-4 font-extrabold text-red-400 hover:bg-red-600 hover:text-white">
        <Phone size={19} /> Get help now
      </button>

      {/* Drawn on the page itself, because the side menu moves */}
      {showModal && createPortal(
        <div role="dialog" aria-modal="true" aria-label="Emergency resources" onKeyDown={e => e.key === 'Escape' && setShowModal(false)} className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
          <div className="bg-surface max-w-md w-full max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="bg-red-700 p-6 relative">
              <button
                autoFocus onClick={() => setShowModal(false)}
                aria-label="Close" className="absolute top-4 right-4 text-white hover:bg-white/20 rounded-full p-1"
              >
                <X size={24} />
              </button>
              <div className="flex items-center space-x-3">
                <AlertTriangle size={32} className="text-white" />
                <h2 className="text-2xl text-white">
                  Emergency Resources
                </h2>
              </div>
            </div>

            {/* Content */}
            <div className="p-6 space-y-4">
              <div className="bg-red-500/10 border-l-4 border-red-500 p-4">
                <p className="font-semibold text-red-400">
                  🚨 In an emergency, call 911 (US) or your local emergency number
                </p>
              </div>

              <div className="space-y-3">
                <h3 className="text-ink">
                  Help in the US
                </h3>

                <a
                  href="tel:988"
                  className="block p-4 bg-brand/10 hover:bg-brand/10 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-ink">
                        Suicide & Crisis Lifeline
                      </p>
                      <p className="text-sm text-muted">
                        24/7 Support
                      </p>
                    </div>
                    <div className="text-2xl font-bold text-brand">
                      988
                    </div>
                  </div>
                </a>

                <div className="p-4 bg-brand/10">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-ink">
                        Crisis Text Line
                      </p>
                      <p className="text-sm text-muted">
                        Text HOME to 741741
                      </p>
                    </div>
                    <div className="text-xl font-bold text-brand">
                      SMS
                    </div>
                  </div>
                </div>

                <a
                  href="tel:18883757767"
                  className="block p-4 bg-green-500/10 hover:bg-green-500/10 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-ink">
                        Eating Disorders Helpline
                      </p>
                      <p className="text-sm text-muted">
                        ANAD, weekdays 9am to 9pm Central
                      </p>
                    </div>
                    <div className="text-sm font-bold text-green-400">
                      1-888-375-7767
                    </div>
                  </div>
                </a>

                <a href="https://findahelpline.com" target="_blank" rel="noopener noreferrer" className="block bg-brand p-4 text-center font-extrabold text-black">
                  Find help in another country
                </a>

                <a
                  href="tel:911"
                  className="block p-4 bg-red-500/10 hover:bg-red-500/20 transition-colors border-2 border-red-500"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-bold text-red-400">
                        Medical Emergency
                      </p>
                      <p className="text-sm text-red-400">
                        Immediate danger or life-threatening
                      </p>
                    </div>
                    <div className="text-3xl font-bold text-red-400">
                      911
                    </div>
                  </div>
                </a>
              </div>

              <div className="text-sm text-muted space-y-2">
                <p>
                  <strong>When to call 911:</strong>
                </p>
                <ul className="list-disc ml-5 space-y-1">
                  <li>Chest pain or difficulty breathing</li>
                  <li>Severe allergic reaction</li>
                  <li>Loss of consciousness</li>
                  <li>Severe bleeding or injury</li>
                  <li>Thoughts of harming yourself or others</li>
                </ul>
              </div>
            </div>

            {/* Footer */}
            <div className="bg-raised p-4">
              <button
                onClick={() => setShowModal(false)}
                className="w-full py-3 bg-raised text-ink font-semibold hover:bg-line transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
