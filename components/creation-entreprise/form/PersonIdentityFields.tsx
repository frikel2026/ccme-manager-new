import { IDENTITY_TYPES } from "@/lib/creation-entreprise/associate-utils";
import type { IdentityType } from "@/lib/creation-entreprise/types";
import { FieldError, inputClass, inputErrorClass } from "./shared";

type PersonFields = {
  firstName: string;
  lastName: string;
  identityType: IdentityType | "";
  identityNumber: string;
  identityExpirationDate: string;
  address: string;
  phone: string;
  email: string;
  role?: string;
};

type Props = {
  prefix: string;
  person: PersonFields;
  errors: Record<string, string>;
  onChange: (patch: Partial<PersonFields>) => void;
  showRole?: boolean;
  roleOptions?: string[];
  roleLabel?: string;
};

export function PersonIdentityFields({
  prefix,
  person,
  errors,
  onChange,
  showRole,
  roleOptions = [],
  roleLabel = "Rôle",
}: Props) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div>
        <label className="text-sm font-medium">
          Prénom <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          value={person.firstName}
          onChange={(e) => onChange({ firstName: e.target.value })}
          className={errors[`${prefix}_firstName`] ? inputErrorClass : inputClass}
        />
        <FieldError message={errors[`${prefix}_firstName`]} />
      </div>
      <div>
        <label className="text-sm font-medium">
          Nom <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          value={person.lastName}
          onChange={(e) => onChange({ lastName: e.target.value })}
          className={errors[`${prefix}_lastName`] ? inputErrorClass : inputClass}
        />
        <FieldError message={errors[`${prefix}_lastName`]} />
      </div>
      <div>
        <label className="text-sm font-medium">
          Type de pièce d&apos;identité <span className="text-red-500">*</span>
        </label>
        <select
          value={person.identityType}
          onChange={(e) =>
            onChange({ identityType: e.target.value as IdentityType | "" })
          }
          className={errors[`${prefix}_identityType`] ? inputErrorClass : inputClass}
        >
          <option value="">Sélectionnez</option>
          {IDENTITY_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <FieldError message={errors[`${prefix}_identityType`]} />
      </div>
      <div>
        <label className="text-sm font-medium">
          Numéro CIN / passeport <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          value={person.identityNumber}
          onChange={(e) => onChange({ identityNumber: e.target.value })}
          className={errors[`${prefix}_identityNumber`] ? inputErrorClass : inputClass}
        />
        <FieldError message={errors[`${prefix}_identityNumber`]} />
      </div>
      <div>
        <label className="text-sm font-medium">
          Date d&apos;expiration <span className="text-red-500">*</span>
        </label>
        <input
          type="date"
          value={person.identityExpirationDate}
          onChange={(e) => onChange({ identityExpirationDate: e.target.value })}
          className={
            errors[`${prefix}_identityExpirationDate`] ? inputErrorClass : inputClass
          }
        />
        <FieldError message={errors[`${prefix}_identityExpirationDate`]} />
      </div>
      <div>
        <label className="text-sm font-medium">
          Téléphone <span className="text-red-500">*</span>
        </label>
        <input
          type="tel"
          value={person.phone}
          onChange={(e) => onChange({ phone: e.target.value })}
          className={errors[`${prefix}_phone`] ? inputErrorClass : inputClass}
        />
        <FieldError message={errors[`${prefix}_phone`]} />
      </div>
      <div className="sm:col-span-2">
        <label className="text-sm font-medium">
          Adresse complète <span className="text-red-500">*</span>
        </label>
        <textarea
          rows={2}
          value={person.address}
          onChange={(e) => onChange({ address: e.target.value })}
          className={`${errors[`${prefix}_address`] ? inputErrorClass : inputClass} resize-y`}
        />
        <FieldError message={errors[`${prefix}_address`]} />
      </div>
      <div className="sm:col-span-2">
        <label className="text-sm font-medium">
          Email <span className="text-red-500">*</span>
        </label>
        <input
          type="email"
          value={person.email}
          onChange={(e) => onChange({ email: e.target.value })}
          className={errors[`${prefix}_email`] ? inputErrorClass : inputClass}
        />
        <FieldError message={errors[`${prefix}_email`]} />
      </div>
      {showRole && roleOptions.length > 0 && (
        <div className="sm:col-span-2">
          <label className="text-sm font-medium">
            {roleLabel} <span className="text-red-500">*</span>
          </label>
          <select
            value={person.role ?? ""}
            onChange={(e) => onChange({ role: e.target.value })}
            className={errors[`${prefix}_role`] ? inputErrorClass : inputClass}
          >
            <option value="">Sélectionnez</option>
            {roleOptions.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          <FieldError message={errors[`${prefix}_role`]} />
        </div>
      )}
    </div>
  );
}
