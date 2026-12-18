import { useId, type ReactNode } from "react";
import { DHAKA_AREAS, isValidPhone, normalizePhone } from "@/lib/contact";
import type { Contact } from "@/lib/saved";

export type ContactErrors = Partial<Record<keyof Contact, string>>;

/** The same rules as the orders API, so most mistakes are caught before sending. */
export function checkContact(contact: Contact): ContactErrors {
  const errors: ContactErrors = {};
  if (!isValidPhone(normalizePhone(contact.phone))) {
    errors.phone = "Enter a mobile number like 01712345678.";
  }
  if (!contact.area) errors.area = "Choose your area.";
  if (contact.address.trim().length < 5) errors.address = "Enter your house, road and flat.";
  return errors;
}

// text-base (16px) stops iPhones from zooming in when a field is tapped.
const FIELD = "mt-1 w-full rounded-lg border bg-white px-3 py-2.5 text-base";

/** Phone, area and address: the only things a customer has to type. */
export function ContactFields({
  contact,
  errors,
  onChange,
}: {
  contact: Contact;
  errors: ContactErrors;
  /** Sends only the field that changed, so two quick changes can't overwrite each other. */
  onChange: (change: Partial<Contact>) => void;
}) {
  const id = useId();
  const border = (field: keyof Contact) => (errors[field] ? "border-red-600" : "border-gray-300");

  return (
    <section aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className="text-lg font-semibold">
        Deliver to
      </h2>

      <Field id={`${id}-phone`} label="Mobile number" error={errors.phone}>
        <input
          id={`${id}-phone`}
          data-field="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          enterKeyHint="next"
          placeholder="01712345678"
          value={contact.phone}
          onChange={(event) => onChange({ phone: event.target.value })}
          // "+880 1712-345678" is tidied to "01712345678".
          onBlur={(event) => onChange({ phone: normalizePhone(event.target.value) })}
          aria-invalid={Boolean(errors.phone)}
          aria-describedby={errors.phone ? `${id}-phone-error` : undefined}
          className={`${FIELD} ${border("phone")}`}
        />
      </Field>

      <Field id={`${id}-area`} label="Area" error={errors.area}>
        <select
          id={`${id}-area`}
          data-field="area"
          value={contact.area}
          onChange={(event) => onChange({ area: event.target.value })}
          aria-invalid={Boolean(errors.area)}
          aria-describedby={errors.area ? `${id}-area-error` : undefined}
          className={`${FIELD} ${border("area")}`}
        >
          <option value="">Choose your area</option>
          {DHAKA_AREAS.map((area) => (
            <option key={area} value={area}>
              {area}
            </option>
          ))}
        </select>
      </Field>

      <Field id={`${id}-address`} label="House, road and flat" error={errors.address}>
        <input
          id={`${id}-address`}
          data-field="address"
          autoComplete="street-address"
          enterKeyHint="done"
          placeholder="House 12, Road 5, Flat 3B"
          value={contact.address}
          onChange={(event) => onChange({ address: event.target.value })}
          aria-invalid={Boolean(errors.address)}
          aria-describedby={errors.address ? `${id}-address-error` : undefined}
          className={`${FIELD} ${border("address")}`}
        />
      </Field>
    </section>
  );
}

function Field({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error: string | undefined;
  children: ReactNode;
}) {
  return (
    <div className="mt-3">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="mt-1 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
