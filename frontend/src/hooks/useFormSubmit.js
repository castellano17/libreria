import { useState } from "react";

export function useFormSubmit(save) {
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsSaving(true);
    setError(null);
    try {
      await save();
    } catch (saveError) {
      setError(saveError.message);
      setIsSaving(false);
    }
  };

  return { isSaving, error, handleSubmit };
}
