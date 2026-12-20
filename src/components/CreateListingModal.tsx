import { ArrowLeft, ArrowRight, Check, ImagePlus, Loader2, PenLine, Trash2, X } from 'lucide-react';
import { useEffect, useState, type ChangeEvent } from 'react';
import { generateAiBio } from '../services/geminiService';
import {
  ALL_LIFESTYLE_TAGS,
  POPULAR_CITIES,
  type CurrencyCode,
  type GenderPreference,
  type LifestyleTag,
  type Listing,
  type ListingKind,
  type MoveInTimeline,
  type Occupation,
  type RoomType,
  type UserProfile,
} from '../types';
import { CITY_COORDS, formatMoney } from '../utils/format';

interface CreateListingModalProps {
  open: boolean;
  defaultKind: ListingKind;
  userProfile: UserProfile;
  currency: CurrencyCode;
  onClose: () => void;
  onCreate: (listing: Listing) => void;
}

function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxWidth = 900;
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.onerror = () => reject(new Error('Could not process image file.'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.readAsDataURL(file);
  });
}

const COMMON_AMENITIES = [
  'Wi-Fi',
  'Attached Bath',
  'Study Desk',
  'AC',
  'Washing Machine',
  'Full Kitchen',
  'Power Backup',
  'Cook & Maid',
  'Parking',
];

export function CreateListingModal({
  open,
  defaultKind,
  userProfile,
  currency,
  onClose,
  onCreate,
}: CreateListingModalProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [kind, setKind] = useState<ListingKind>(defaultKind);
  const [title, setTitle] = useState('');
  const [hostName, setHostName] = useState(userProfile.name);
  const [hostAge, setHostAge] = useState(25);
  const [occupation, setOccupation] = useState<Occupation>(userProfile.occupation);
  const [verified, setVerified] = useState(userProfile.verified);
  const [city, setCity] = useState(userProfile.city);
  const [locality, setLocality] = useState(userProfile.preferredLocality);
  const [landmark, setLandmark] = useState('');
  const [monthlyRent, setMonthlyRent] = useState(userProfile.maxBudget || 14000);
  const [deposit, setDeposit] = useState(28000);
  const [roomType, setRoomType] = useState<RoomType>('Private');
  const [moveIn, setMoveIn] = useState<MoveInTimeline>(userProfile.moveIn);
  const [genderPreference, setGenderPreference] = useState<GenderPreference>('Any');
  const [lifestyleTags, setLifestyleTags] = useState<LifestyleTag[]>(
    userProfile.lifestyleTags.length > 0 ? userProfile.lifestyleTags : ['Non-Smoker', 'Quiet']
  );
  const [amenities, setAmenities] = useState<string[]>(['Wi-Fi', 'Full Kitchen']);
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState<string>('');
  const [bioLoading, setBioLoading] = useState(false);
  const [bioError, setBioError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!open) return;
    setStep(1);
    setKind(defaultKind);
    setHostName(userProfile.name);
    setOccupation(userProfile.occupation);
    setVerified(userProfile.verified);
    setCity(userProfile.city);
    setLocality(userProfile.preferredLocality);
    setMonthlyRent(userProfile.maxBudget || 14000);
    setMoveIn(userProfile.moveIn);
    setLifestyleTags(
      userProfile.lifestyleTags.length > 0 ? userProfile.lifestyleTags : ['Non-Smoker', 'Quiet']
    );
    setBioError(null);
    setFormError(null);
  }, [open, defaultKind, userProfile]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const toggleTag = (tag: LifestyleTag) => {
    setLifestyleTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const toggleAmenity = (item: string) => {
    setAmenities((prev) =>
      prev.includes(item) ? prev.filter((a) => a !== item) : [...prev, item]
    );
  };

  const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFormError('Please select a JPG, PNG, or WebP image file.');
      return;
    }
    setUploading(true);
    setFormError(null);
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setImageUrl(dataUrl);
    } catch {
      setFormError('Could not process that photo. Please try a smaller image.');
    } finally {
      setUploading(false);
    }
  };

  const handleWriteBio = async () => {
    setBioLoading(true);
    setBioError(null);
    try {
      const draft = await generateAiBio({
        role: kind,
        occupation,
        city,
        locality,
        lifestyleTags,
        roomType,
        budget: monthlyRent,
        notes: landmark,
      });
      if (draft) setDescription(draft);
    } catch (err) {
      setBioError(err instanceof Error ? err.message : 'Could not draft bio right now.');
    } finally {
      setBioLoading(false);
    }
  };

  const handleNext = () => {
    setFormError(null);
    if (step === 1) {
      if (!locality.trim() || !title.trim()) {
        setFormError('Please enter a short headline and neighborhood before continuing.');
        return;
      }
      setStep(2);
    } else if (step === 2) {
      setStep(3);
    }
  };

  const handleSubmit = () => {
    if (!title.trim() || !locality.trim() || !hostName.trim()) {
      setFormError('Please fill in your name, title, and neighborhood.');
      return;
    }
    const baseCoords = CITY_COORDS[city.toLowerCase()] ?? { lat: 17.4401, lng: 78.3489 };
    const jitter = () => (Math.random() - 0.5) * 0.03;

    const newListing: Listing = {
      id: `user-${Date.now()}`,
      kind,
      title: title.trim(),
      hostName: hostName.trim(),
      hostAge: Math.max(18, Math.min(75, Number(hostAge) || 25)),
      hostGender: userProfile.gender === 'Prefer not to say' ? 'Non-Binary' : userProfile.gender,
      verified,
      verifiedLabel: occupation === 'Student' ? 'Verified Student' : 'Verified Professional',
      occupation,
      city,
      locality: locality.trim(),
      landmark: landmark.trim() || `Central ${locality.trim()}`,
      coords: { lat: baseCoords.lat + jitter(), lng: baseCoords.lng + jitter() },
      monthlyRent: Math.max(2000, Number(monthlyRent) || 12000),
      deposit: kind === 'room' ? Math.max(0, Number(deposit) || 0) : undefined,
      roomType,
      moveIn,
      genderPreference,
      lifestyleTags: lifestyleTags.length > 0 ? lifestyleTags : ['Non-Smoker'],
      amenities,
      description:
        description.trim() ||
        `Looking for a respectful, tidy flatmate in ${locality.trim()}, ${city}. Happy to chat about house routines and utility splits.`,
      imageUrl: imageUrl || undefined,
      createdAt: new Date().toISOString(),
      isSample: false,
      privateContactNote: 'Contact details shared after mutual acceptance in chat.',
    };

    onCreate(newListing);
    setStep(1);
    setTitle('');
    setLandmark('');
    setDescription('');
    setImageUrl('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm rm-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-wizard-title"
    >
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />

      <div className="rm-modal-enter relative w-full max-w-xl max-h-[90vh] flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 id="create-wizard-title" className="font-display text-lg font-bold text-slate-900 dark:text-slate-50">
              {kind === 'room' ? 'Post a Room' : 'Create Seeker Profile'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Step {step} of 3 · {step === 1 ? 'Location & Rent' : step === 2 ? 'Lifestyle & Preferences' : 'Bio & Photo'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close wizard"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Progress hairline */}
        <div className="h-1 w-full bg-slate-100 dark:bg-slate-800">
          <div
            className="h-full bg-teal-700 dark:bg-teal-400 transition-all duration-200"
            style={{ width: `${(step / 3) * 100}%` }}
          />
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto rm-scroll p-6 space-y-5">
          {step === 1 && (
            <>
              {/* Listing Type Switch */}
              <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setKind('room')}
                  className={`py-2 text-xs font-semibold rounded-md transition-colors ${
                    kind === 'room'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  I have a room
                </button>
                <button
                  type="button"
                  onClick={() => setKind('seeker')}
                  className={`py-2 text-xs font-semibold rounded-md transition-colors ${
                    kind === 'seeker'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  I need a room
                </button>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Headline
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={
                    kind === 'room'
                      ? 'e.g. Bright private room in quiet 2BHK near Metro'
                      : 'e.g. Software engineer seeking peaceful flat in Indiranagar'
                  }
                  className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600/40"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Your name
                  </label>
                  <input
                    type="text"
                    value={hostName}
                    onChange={(e) => setHostName(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600/40"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Age & role
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min={18}
                      max={75}
                      value={hostAge}
                      onChange={(e) => setHostAge(Number(e.target.value))}
                      className="w-20 px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-mono-num"
                    />
                    <select
                      value={occupation}
                      onChange={(e) => setOccupation(e.target.value as Occupation)}
                      className="flex-1 min-w-0 px-2.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    >
                      <option value="Working Professional">Professional</option>
                      <option value="Student">Student</option>
                      <option value="Founder / Freelancer">Freelancer</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    City
                  </label>
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                  >
                    {POPULAR_CITIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    General locality
                  </label>
                  <input
                    type="text"
                    value={locality}
                    onChange={(e) => setLocality(e.target.value)}
                    placeholder="e.g. Gachibowli"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Nearby landmark (no exact door number)
                </label>
                <input
                  type="text"
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  placeholder="e.g. 1 km from IT corridor or Metro station"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {kind === 'room' ? 'Monthly rent (₹)' : 'Max budget (₹)'}
                  </label>
                  <input
                    type="number"
                    min={2000}
                    step={500}
                    value={monthlyRent}
                    onChange={(e) => setMonthlyRent(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-mono-num"
                  />
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Display preview: {formatMoney(monthlyRent, currency)}/mo
                  </p>
                </div>
                {kind === 'room' && (
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Security deposit (₹)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={1000}
                      value={deposit}
                      onChange={(e) => setDeposit(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-mono-num"
                    />
                  </div>
                )}
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Room type
                  </label>
                  <select
                    value={roomType}
                    onChange={(e) => setRoomType(e.target.value as RoomType)}
                    className="w-full px-2.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                  >
                    <option value="Private">Private</option>
                    <option value="Shared">Shared</option>
                    <option value="Entire Flat">Entire Flat</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Move-in
                  </label>
                  <select
                    value={moveIn}
                    onChange={(e) => setMoveIn(e.target.value as MoveInTimeline)}
                    className="w-full px-2.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                  >
                    <option value="Immediate">Immediate</option>
                    <option value="This Month">This Month</option>
                    <option value="Next Month">Next Month</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Preference
                  </label>
                  <select
                    value={genderPreference}
                    onChange={(e) => setGenderPreference(e.target.value as GenderPreference)}
                    className="w-full px-2.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                  >
                    <option value="Any">Any</option>
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Lifestyle habits
                </label>
                <div className="flex flex-wrap gap-2">
                  {ALL_LIFESTYLE_TAGS.map((tag) => {
                    const active = lifestyleTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleTag(tag)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                          active
                            ? 'bg-teal-50 text-teal-800 border-teal-600 dark:bg-teal-950/70 dark:text-teal-200 dark:border-teal-500'
                            : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {kind === 'room' ? 'Amenities included' : 'Important amenities'}
                </label>
                <div className="flex flex-wrap gap-2">
                  {COMMON_AMENITIES.map((item) => {
                    const active = amenities.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => toggleAmenity(item)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                          active
                            ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100'
                            : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {item}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="flex items-center justify-between gap-3 p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 cursor-pointer">
                <div>
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    Show Verified {occupation === 'Student' ? 'Student' : 'Professional'} badge
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Demo toggle indicating ID/work email verification status
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={verified}
                  onChange={(e) => setVerified(e.target.checked)}
                  className="w-4 h-4 accent-teal-700 dark:accent-teal-400"
                />
              </label>
            </>
          )}

          {step === 3 && (
            <>
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    About you & expectations
                  </label>
                  <button
                    type="button"
                    onClick={handleWriteBio}
                    disabled={bioLoading}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-teal-600/70 text-teal-800 dark:text-teal-300 dark:border-teal-500/70 hover:bg-teal-50 dark:hover:bg-teal-950/50 transition-colors disabled:opacity-60"
                  >
                    {bioLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <PenLine className="w-3.5 h-3.5" />
                    )}
                    {bioLoading ? 'Writing...' : 'Write with AI'}
                  </button>
                </div>
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Share your daily schedule, cleaning habits, and what makes a good flatmate..."
                  className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600/40"
                />
                {bioError && (
                  <p className="text-xs text-amber-800 dark:text-amber-300">{bioError}</p>
                )}
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Photo upload (optional, stored locally)
                </label>
                {imageUrl ? (
                  <div className="relative aspect-[16/9] rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700">
                    <img
                      src={imageUrl}
                      alt="Uploaded preview"
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setImageUrl('')}
                      aria-label="Remove uploaded photo"
                      className="absolute top-2.5 right-2.5 p-2 rounded-lg bg-slate-950/75 text-white hover:bg-slate-950 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center gap-2 py-8 px-4 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-900/40 hover:border-teal-600 dark:hover:border-teal-400 cursor-pointer transition-colors">
                    {uploading ? (
                      <Loader2 className="w-6 h-6 animate-spin text-teal-700" />
                    ) : (
                      <ImagePlus className="w-6 h-6 text-slate-400" />
                    )}
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      {uploading ? 'Compressing photo...' : 'Choose an image from your device'}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      Automatically resized for browser storage
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="sr-only"
                    />
                  </label>
                )}
              </div>
            </>
          )}

          {formError && (
            <p className="text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 rounded-lg px-3 py-2">
              {formError}
            </p>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/60">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 rounded-lg transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            >
              Cancel
            </button>
          )}

          {step < 3 ? (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400 rounded-lg transition-colors"
            >
              Next
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400 rounded-lg transition-colors"
            >
              <Check className="w-4 h-4" />
              {kind === 'room' ? 'Publish Room' : 'Publish Profile'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
