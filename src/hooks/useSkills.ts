import { useEffect, useState } from "react";

import { skillService } from "@/services";
import type { ISkill } from "@/types";

interface UseSkillsState {
  skills: ISkill[];
  loading: boolean;
  error: string | null;
}

export function useSkills(): UseSkillsState {
  const [skills, setSkills] = useState<ISkill[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    skillService
      .getSkills()
      .then(({ data, error: serviceError }) => {
        if (!isMounted) return;
        if (serviceError) {
          setError(serviceError.message);
          return;
        }
        setSkills(data);
      })
      .catch((err) => {
        if (!isMounted) return;
        const message = err instanceof Error ? err.message : "Failed to load skills";
        setError(message);
      })
      .finally(() => {
        if (isMounted) {
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  return { skills, loading, error };
}
