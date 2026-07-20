"""
Warehouse Space Optimizer — First Fit Decreasing (FFD) Bin Packing.
==================================================================
Allocates cargo items to warehouse racks using a greedy bin-packing
approach.  Items are sorted by total volume (largest first), then
assigned to the first rack that has sufficient remaining capacity.

Volume estimates per unit by size category (in cubic metres):
  - small  : 0.125 m³  (0.5 × 0.5 × 0.5)
  - medium : 0.50  m³  (1.0 × 1.0 × 0.5)
  - large  : 1.50  m³  (1.5 × 1.0 × 1.0)

Zone assignment by total weight of the item batch:
  - Heavy Load  : total_weight >= 500 kg
  - Medium Load : total_weight >= 100 kg
  - Light Load  : total_weight <  100 kg
"""

from __future__ import annotations

from dataclasses import dataclass, field

# ---------------------------------------------------------------------------
# Volume look-up per unit (m³)
# ---------------------------------------------------------------------------
UNIT_VOLUME_M3: dict[str, float] = {
    "small": 0.125,    # 50 cm × 50 cm × 50 cm
    "medium": 0.50,    # 100 cm × 100 cm × 50 cm
    "large": 1.50,     # 150 cm × 100 cm × 100 cm
}

# Max usable fraction of total warehouse volume (accounting for aisles, etc.)
USABLE_FRACTION = 0.80

# Capacity of a single rack in m³ (standard pallet rack ≈ 3 m³)
RACK_CAPACITY_M3 = 3.0


@dataclass
class RackSlot:
    """Represents a single rack with remaining capacity."""

    rack_id: str
    block: str
    remaining_m3: float = RACK_CAPACITY_M3
    items: list[str] = field(default_factory=list)


@dataclass
class AllocationResult:
    """Result of the bin-packing allocation."""

    allocations: list[dict]     # [{item, qty, assigned_rack, zone}, ...]
    space_utilization_pct: float
    total_racks_used: int
    remaining_capacity_pct: float


# ---------------------------------------------------------------------------
# Zone helpers
# ---------------------------------------------------------------------------

def _weight_zone(total_weight_kg: float) -> str:
    """Assign a zone label based on the total weight of the item batch."""
    if total_weight_kg >= 500:
        return "Heavy Load"
    if total_weight_kg >= 100:
        return "Medium Load"
    return "Light Load"


def _block_label(index: int) -> str:
    """Generate a block letter from a zero-based index (0→A, 1→B, ...)."""
    return chr(ord("A") + (index % 26))


# ---------------------------------------------------------------------------
# FFD Bin Packing
# ---------------------------------------------------------------------------

def allocate_warehouse(
    warehouse_volume_m3: float,
    items: list[dict],
) -> AllocationResult:
    """
    Allocate items to racks using First Fit Decreasing (FFD).

    Parameters
    ----------
    warehouse_volume_m3 : total physical volume of the warehouse.
    items : list of dicts with keys: name, qty, size, weight_kg.

    Returns
    -------
    AllocationResult with rack assignments and utilisation metrics.
    """
    usable_volume = warehouse_volume_m3 * USABLE_FRACTION
    max_racks = max(1, int(usable_volume / RACK_CAPACITY_M3))

    # --- Prepare item batches with volumes ---------------------------------
    batches: list[dict] = []
    for item in items:
        unit_vol = UNIT_VOLUME_M3.get(item["size"], 0.125)
        total_vol = unit_vol * item["qty"]
        total_weight = item["weight_kg"] * item["qty"]
        batches.append({
            "name": item["name"],
            "qty": item["qty"],
            "total_vol_m3": total_vol,
            "total_weight_kg": total_weight,
            "zone": _weight_zone(total_weight),
        })

    # Sort by total volume descending (FFD strategy)
    batches.sort(key=lambda b: b["total_vol_m3"], reverse=True)

    # --- Allocate to racks -------------------------------------------------
    racks: list[RackSlot] = []
    allocations: list[dict] = []

    for batch in batches:
        vol_needed = batch["total_vol_m3"]
        placed = False

        # Try to fit into an existing rack
        for rack in racks:
            if rack.remaining_m3 >= vol_needed:
                rack.remaining_m3 -= vol_needed
                rack.items.append(batch["name"])
                allocations.append({
                    "item": batch["name"],
                    "qty": batch["qty"],
                    "assigned_rack": rack.rack_id,
                    "zone": batch["zone"],
                })
                placed = True
                break

        # No existing rack fits → create new rack(s)
        if not placed:
            remaining_vol = vol_needed
            first_rack_for_item = True
            while remaining_vol > 0 and len(racks) < max_racks + 20:
                # Create a new rack
                idx = len(racks)
                block = _block_label(idx)
                new_rack = RackSlot(
                    rack_id=f"Rack-{idx + 1} (Blok {block})",
                    block=block,
                )
                fit = min(remaining_vol, new_rack.remaining_m3)
                new_rack.remaining_m3 -= fit
                new_rack.items.append(batch["name"])
                racks.append(new_rack)
                remaining_vol -= fit

                if first_rack_for_item:
                    allocations.append({
                        "item": batch["name"],
                        "qty": batch["qty"],
                        "assigned_rack": new_rack.rack_id,
                        "zone": batch["zone"],
                    })
                    first_rack_for_item = False

    # --- Calculate utilisation metrics -------------------------------------
    total_item_volume = sum(b["total_vol_m3"] for b in batches)
    utilization_pct = min(
        round((total_item_volume / usable_volume) * 100, 2) if usable_volume > 0 else 0.0,
        100.0,
    )
    remaining_pct = round(100.0 - utilization_pct, 2)

    return AllocationResult(
        allocations=allocations,
        space_utilization_pct=utilization_pct,
        total_racks_used=len(racks),
        remaining_capacity_pct=remaining_pct,
    )
