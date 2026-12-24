'use client';

import { useState, useEffect } from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface MedicalDisclaimerProps {
  onAccept: () => void;
  onDecline: () => void;
}

export default function MedicalDisclaimer({ onAccept, onDecline }: MedicalDisclaimerProps) {
  const [hasAccepted, setHasAccepted] = useState(false);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    // Check if user has already accepted
    const accepted = localStorage.getItem('medical_disclaimer_accepted');
    if (!accepted) {
      setShowModal(true);
    } else {
      setHasAccepted(true);
    }
  }, []);

  const handleAccept = () => {
    localStorage.setItem('medical_disclaimer_accepted', 'true');
    localStorage.setItem('medical_disclaimer_date', new Date().toISOString());
    setHasAccepted(true);
    setShowModal(false);
    onAccept();
  };

  const handleDecline = () => {
    setShowModal(false);
    onDecline();
  };

  if (!showModal) return null;

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-surface max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-red-700 p-6">
          <div className="flex items-center space-x-3">
            <AlertTriangle size={32} className="text-white" />
            <h2 className="text-2xl text-white">
              Important Medical Disclaimer
            </h2>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4 text-ink">
          <div className="bg-red-500/10 border-l-4 border-red-500 p-4">
            <p className="font-semibold text-red-400">
              ⚠️ THIS APP IS NOT A SUBSTITUTE FOR PROFESSIONAL MEDICAL ADVICE
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="text-lg text-ink">
              Please Read Carefully:
            </h3>

            <div className="space-y-2">
              <p>
                <strong>1. Not Medical Advice:</strong> This app provides general wellness information and tracking tools. It is NOT intended to diagnose, treat, cure, or prevent any disease or medical condition.
              </p>

              <p>
                <strong>2. Consult Healthcare Professionals:</strong> Always consult with qualified healthcare providers before:
              </p>
              <ul className="list-disc ml-6 space-y-1">
                <li>Starting any new exercise program</li>
                <li>Making dietary changes</li>
                <li>Taking supplements or medications</li>
                <li>If you have any medical conditions</li>
                <li>If you are pregnant or breastfeeding</li>
              </ul>

              <p>
                <strong>3. Emergency Situations:</strong> If you experience:
              </p>
              <ul className="list-disc ml-6 space-y-1">
                <li>Chest pain or difficulty breathing</li>
                <li>Severe allergic reactions</li>
                <li>Loss of consciousness or severe dizziness</li>
                <li>Any medical emergency</li>
              </ul>
              <p className="font-bold text-red-400">
                CALL 911 IMMEDIATELY - Do not rely on this app
              </p>

              <p>
                <strong>4. Accuracy Limitations:</strong> While we strive for accuracy, calculations and recommendations are estimates. Individual results may vary. Always verify information with healthcare professionals.
              </p>

              <p>
                <strong>5. User Responsibility:</strong> You are responsible for:
              </p>
              <ul className="list-disc ml-6 space-y-1">
                <li>Providing accurate health information</li>
                <li>Following safety warnings and contraindications</li>
                <li>Stopping activities if you experience pain or discomfort</li>
                <li>Seeking medical attention when needed</li>
              </ul>

              <p>
                <strong>6. Liability:</strong> By using this app, you acknowledge that the developers, creators, and operators are not liable for any injuries, health issues, or adverse effects resulting from use of this app.
              </p>

              <p>
                <strong>7. Medical Conditions:</strong> If you have any of the following, you MUST consult a doctor before using exercise or nutrition features:
              </p>
              <ul className="list-disc ml-6 space-y-1">
                <li>Heart disease or high blood pressure</li>
                <li>Diabetes</li>
                <li>Pregnancy</li>
                <li>Joint, bone, or muscle injuries</li>
                <li>Eating disorders (current or history)</li>
                <li>Any chronic medical condition</li>
              </ul>
            </div>
          </div>

          <div className="bg-brand/10 border-l-4 border-brand p-4">
            <p className="text-sm">
              <strong>Crisis Resources:</strong> If you're experiencing a mental health crisis:
              <br />
              • Suicide & Crisis Lifeline (US): 988
              <br />
              • Crisis Text Line: Text HOME to 741741
              <br />
              • ANAD eating disorders helpline (US, weekdays): 1-888-375-7767
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-raised p-6 border-t border-line">
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={handleDecline}
              className="flex-1 px-6 py-3 border-2 border-line font-semibold text-ink hover:bg-line transition-colors"
            >
              I Do Not Accept
            </button>
            <button
              onClick={handleAccept}
              className="flex-1 px-6 py-3 bg-brand text-black font-semibold transition-all"
            >
              I Understand and Accept
            </button>
          </div>
          <p className="text-xs text-muted mt-3 text-center">
            By accepting, you acknowledge that you have read and understood this disclaimer
          </p>
        </div>
      </div>
    </div>
  );
}
