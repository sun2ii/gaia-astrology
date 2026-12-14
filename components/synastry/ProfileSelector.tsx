"use client";

import { useState } from "react";
import { BirthFormEditor } from "@/components/BirthChartPanel";
import type { Observer } from "@/lib/astronomy/types";
import { birthDataFromForm, emptyBirthForm } from "@/lib/profiles/form";
import type { BirthForm, BirthProfile } from "@/lib/profiles/types";

type Props = {
  profiles: BirthProfile[];
  aId: string | null;
  bId: string | null;
  onPick: (side: "a" | "b", id: string) => void;
  /** Saves a new person and returns its id. */
  onAdd: (label: string, form: BirthForm) => string;
  currentObserver: Observer;
};

/**
 * Two columns, one per person. A profile chosen on one side is disabled on
 * the other, so the pair is always two different people.
 */
export function ProfileSelector({ profiles, aId, bId, onPick, onAdd, currentObserver }: Props) {
  const [adding, setAdding] = useState(profiles.length < 2);
  const [label, setLabel] = useState("");
  const [form, setForm] = useState<BirthForm>(() => emptyBirthForm(currentObserver));

  const column = (side: "a" | "b", title: string) => {
    const mine = side === "a" ? aId : bId;
    const other = side === "a" ? bId : aId;
    return (
      <fieldset className="pick-column">
        <legend>{title}</legend>
        {profiles.length === 0 ? <p className="muted">No one saved yet.</p> : null}
        {profiles.map((p) => {
          const valid = Boolean(birthDataFromForm(p.form));
          const disabled = p.id === other || !valid;
          return (
            <button
              key={p.id}
              type="button"
              role="radio"
              aria-checked={p.id === mine}
              disabled={disabled}
              className={`pick-row${p.id === mine ? " lit" : ""}`}
              onClick={() => onPick(side, p.id)}
              title={!valid ? "Birth data incomplete: edit it in the birth chart panel" : p.id === other ? "Already chosen on the other side" : undefined}
            >
              <span>{p.label}</span>
              <small>
                {valid ? p.form.date : "incomplete"}
                {valid && !p.form.timeKnown ? " · no time" : ""}
              </small>
            </button>
          );
        })}
      </fieldset>
    );
  };

  return (
    <>
      <div className="pick-grid">
        {column("a", "Person A")}
        {column("b", "Person B")}
      </div>

      {adding ? (
        <div className="add-person">
          <h3>Add a person</h3>
          <div className="controls">
            <label>
              <span>Name or label</span>
              <input type="text" value={label} placeholder="Partner" onChange={(e) => setLabel(e.target.value)} />
            </label>
          </div>
          <BirthFormEditor
            form={form}
            onChange={setForm}
            currentObserver={currentObserver}
            submitLabel="Save this person"
            intro={<p className="detail-note">Their birth date, time and place. Saved only in this browser.</p>}
            onSubmit={(f) => {
              const id = onAdd(label || `Person ${profiles.length + 1}`, f);
              if (!aId) onPick("a", id);
              else if (!bId) onPick("b", id);
              setLabel("");
              setForm(emptyBirthForm(currentObserver));
              setAdding(false);
            }}
            onClear={profiles.length > 0 ? () => setAdding(false) : undefined}
            clearLabel="Cancel"
          />
        </div>
      ) : (
        <button type="button" className="toggle" onClick={() => setAdding(true)}>
          + Add a person
        </button>
      )}
    </>
  );
}
