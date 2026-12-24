import type { Fighter } from "../entities/Fighter";
import type { ActiveStatus } from "../data/types";
import { Events } from "../game/events";

export class StatusSystem {
  static applyPoison(
    target: Fighter,
    duration = 6,
    damagePerSecond = 18,
  ): void {
    target.statuses = target.statuses.filter(
      (status) => status.id !== "poison",
    );

    target.statuses.push({
      id: "poison",
      remaining: duration,
      value: damagePerSecond,
      interval: 0.5,
      elapsed: 0,
    });

    target.scene.events.emit(Events.TAG, target.x, target.y - 90, "POISON");
  }

  static update(fighter: Fighter, delta: number): void {
    const retained: ActiveStatus[] = [];

    for (const status of fighter.statuses) {
      status.remaining -= delta;
      status.elapsed += delta;

      if (status.id === "poison") {
        while (status.elapsed >= status.interval && status.remaining > 0) {
          status.elapsed -= status.interval;

          fighter.takeDamage(status.value * status.interval, undefined, false);
        }
      }

      if (status.remaining > 0) {
        retained.push(status);
      }
    }

    fighter.statuses = retained;
  }
}
