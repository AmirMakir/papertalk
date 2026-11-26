# Facts for "Gravity from the null cone"

**Source:** Venkatesa Chandrasekaran (Stanford), "An algebraic quantization of gravity from the null cone",
arXiv:2611.34924v1 [hep-th], posted 25 Nov 2026: https://arxiv.org/abs/2611.34924. Read the paper there; it is not
copied here.

How this file works: every fact the video uses, in our own words, with its page and equation (printed page numbers,
which equal the PDF pages). Verbatim quotes only where the exact wording matters, and short. Formulas are retyped by
hand and checked against the rendered pages. Each entry: **claim** (source), then *plain*: how the video says it.
This is the public copy. The working facts file for the video stayed local and quoted much more.

## The paper

- A v1 preprint, not refereed. The abstract opens with the verb *propose*. Sections 1–6, acknowledgements on p. 54,
  appendices A–E, 84 references, 34 figures. There is no Discussion or Conclusions section.
- Scope: vacuum general relativity in four dimensions (pure gravity, a cosmological constant allowed). Matter
  appears only in the two-dimensional warm-up (Section 2).

## The problem

- **Expanding gravity around a fixed background gives divergences that cannot be absorbed** (p. 2, citing [1]; p. 33:
  two-loop graviton scattering needs a new counterterm). *Plain:* "At high energies those calculations blow up into
  infinities."
- **Without a fixed background, the clocks and frames are themselves quantum gravity** (p. 5): "the clocks and
  reference frames with which we compare events belong to the same quantum system as spacetime itself." *Plain:*
  "Even the rulers and clocks are made of gravity, and they fluctuate too."

## The idea, step by step

1. **The region is a causal diamond** (pp. 3–4, Fig. 7): the future light cone of a past tip meets the past light cone
   of a future tip along a sphere, the corner S. Small spacelike caps cut off both tips. *Plain:* light leaving one
   moment, light arriving at a later one, meeting along a sphere.
2. **Why light cones** (p. 3): on a null cone, the data along each generator can be chosen freely and the constraints
   solved, so gravity can be quantized without first choosing a background. *Plain:* "gravity can be laid down ray
   by ray, without choosing a background first."
3. **A light ray is a clock** (p. 4): the affine parameter of an incoming generator, zero at the cap, read at the
   corner. Averaged over the sphere it is the clock ū∗ (eq. 3.28). *Plain:* "how far it travels from the bottom to
   the corner."
4. **Gravitational waves make the clock run late** (p. 11; eqs. 3.26c, 3.27, p. 16; Fig. 9). Shear makes a bundle of
   rays enclose less area at a given parameter, so it reaches the same area later. On p. 16: "shear increases the
   affine parameter needed to reach a given ϱS(y) from the vertex." With Ξ(v) = ∫ s β′(s)² ds ≥ 0 (our normalisation of
   3.26c for one shear profile β), the reading is u∗ = ϱS ∫ from ε to 1 of e^Ξ(v) dv (3.27).
5. **What is left after solving the constraints exactly** (p. 14; p. 4; eq. 3.43, p. 19): the two polarizations of
   gravitational radiation along the generators, plus corner data (its area, and the position and orientation of the
   reference frame: the edge modes). Nothing is expanded in G_N. The corner area generates boosts, K = A/(8πG_N).
6. **Quantize** (p. 24; eq. 4.7, p. 27): each canonical pair gets a Gaussian wavefunction; its excitations span a Fock
   space (gravitons, and wiggles of the corner). The algebra of observables is a type I factor (pp. 26, 29): all
   bounded operators on the Hilbert space, as in ordinary quantum mechanics, so states can be counted and traces and
   entropies taken.
7. **Glue diamonds** (p. 4; eqs. 4.29, 4.30, p. 32; Figs. 18–19): stack diamonds in time and set them side by side,
   summing over states on each shared slice. Intermediate states include gravitons of any short wavelength (p. 31).
   Unitarity plus Cauchy–Schwarz bounds the sum of absolute values by the product of the norms (4.30), so it converges
   absolutely. *Plain:* "Probabilities always add up to one, so that sum can never blow up."

## The two-dimensional warm-up (Section 2, pp. 5–11)

- In JT gravity the clock reading depends only on the diamond's width (eq. 2.4c), so states Ψn = h(u∗)e^(2πi n F(u∗))
  with the same clock distribution |h|² are orthogonal for different n (eq. 2.14, p. 9): infinitely many states
  behind the same readings, and the trace diverges (eq. 2.17b, p. 10).
- In four dimensions shear changes the clock, so a bound on the clock also bounds radiation and area (pp. 5, 10).
  *Plain:* "the clock can't feel waves, so infinitely many states hide behind the same readings."

## The results

**R1. A graviton pair, summed at finite G_N** (Section 4.4, pp. 33–34; Fig. 20). On one incoming cone, a pair is
created and annihilated with a phase e^(−ik/s) per mode, s = A/(4G_Nℏ). Summed first, 2 Σ (∆q_k)⁴ e^(−2ik/s) →
Li₂(e^(−2i/s))/(2s²), absolutely convergent for every s > 0 (eq. 4.33). Expanded first, the third-order term is
−(i/s³) Σ 1/k, which grows like log N (eq. 4.34). The paper calls the result "a finite amplitude at every positive GN,
even though its third derivative diverges as GN → 0+" (p. 34). *Plain:* "Expand first, and the sum climbs forever.
Sum first, and it lands on a finite number, in closed form."

**R2. A diamond of bounded size has finitely many states** (Section 5.1–5.2, pp. 35–44). A bound ℓ(D) on the clock
bounds the corner area: ū∗ ≥ (1 − ε)(A/4π)^½ (eq. 5.21), so s ≤ s∗ = πℓ(D)²/[G_Nℏ(1 − ε)²] (eq. 5.30a). If there
were infinitely many states, a corner boost would act almost trivially on them, while it does change the graviton
two-point function across the corner (eq. 5.29); with diffeomorphism invariance this gives a sign contradiction
(eq. 5.38). So the Hilbert space is finite dimensional, and "the corner area can therefore take at most dD distinct
values" (p. 44). *Plain:* "a limit on the clock limits what fits inside … only finitely many states."

**R3. Black hole entropy** (Section 5.3, pp. 45–49). At a marginally trapped sphere (outgoing expansion zero,
ingoing negative, eq. 5.51) each state enters the trace with weight e^(−A/4G_Nℏ), giving S = ⟨A⟩/(4G_Nℏ) + log Z
(eq. 5.50). For a large Schwarzschild black hole the correction is logarithmic, with coefficient q/(2(1 − q))
(eq. 5.65), q = 257/302 from the one-loop factor 106/45 (eqs. 5.67c, 5.68). At fixed mass the coefficient of log s
is 106/45 (eq. 5.69, p. 49), "in agreement with Sen's classic result [34]". [34] is A. Sen, JHEP 04 (2013) 156,
arXiv:1205.0971, a Euclidean computation. The paper does not print Sen's number separately. *Plain:* "the famous
entropy appears: area over four … 106 over 45 … matches what Ashoke Sen found by a completely different method."

**R4. Einstein's equations come back** (Section 6, pp. 51–54). For states sharply peaked on a classical geometry, the
leading order gives the vacuum Einstein equations (eq. 6.4), and one loop adds the averaged graviton term:
E_ab[ḡ] + ⟨E⁽²⁾_ab[h, h]⟩ = O(ℏ²) (eq. 6.13), for coherent initial states (p. 4). *Plain:* "the averaged ripples of
gravitons bending the geometry."

**Acknowledgements** (p. 54): "Several of the calculations and proofs in this paper were developed through detailed,
back and forth collaboration with GPT-6 Astra", over many months, "∼ 400M total tokens spent". The paper says nothing
about which parts, or who checked them.

## Caveats

The author's own:
- The existence step for states in a large diamond is called "strong evidence at finite GN and ℏ" (p. 37), partly
  heuristic (footnote 18, p. 37); the finiteness of R2 rests on it.
- R2 uses a flat-space approximation and a one-loop two-point function (pp. 39–40); R3's log term is one loop, for
  large black holes (p. 47); R4 is through one loop.
- R1 is one two-point function on one cone with a chosen phase, called "a check" in the abstract. It is not the 2 → 2
  scattering amplitude of [1].
- Whether other choices of state give equivalent representations is left open (footnote 20, p. 38).

Ours, for the script:
- Say *proposes*, *argues*, *the paper says*: a v1 preprint, unrefereed.
- Absolute convergence follows from unitarity and Cauchy–Schwarz once the Hilbert space exists: a consequence, not a
  separate result.
- Translating "null" as "made of light rays" is our wording; the paper always says null.

## Real numbers on screen

Every number is computed in the scene code; these are the checks.

| Scene | On screen | Where it comes from |
|---|---|---|
| s04 | 0.90 | the shear-free clock (1 − ε)b with ε = 0.1, b = 1 (p. 35) |
| s04 | 1.18 | eq. 3.27 integrated numerically for the drawn pulse β(v) = 0.4 · smoothstep(0.3, 0.5, v) |
| s05 | area | the corner, A = 4πb² with b = 1 (p. 35); no number shown |
| s07 | gauge ≤ 1 | partial sums of \|a_k b_k\| for unit vectors a_k ∝ 1/k, b_k ∝ (k + 6)^(−0.8): limit 0.713 < 1, as eq. 4.30 requires |
| s08 | staircases | s = 50. White: Σ 1/k (eq. 4.34), 5.19, 9.79, 14.39 at N = 10², 10⁴, 10⁶. Gold: (s/2) Σ sin(2k/s)/k², i.e. s³ \|Im\| of eq. 4.33 |
| s08 | 4.22 | the gold limit (s/2) Cl₂(2/s) = 4.219 = 1 − log 2 + log s to leading order (ours, see below) |
| s10 | 106/45 | eq. 5.69; arithmetic (ours): q/(2(1 − q)) with q = 257/302 is 257/90, minus 1/2 is 106/45 |
| s13 | ~400M tokens | the acknowledgements, p. 54 |

Our numerical check (not in the paper): for s = 50, 200 and 1000, summing (1/(2s²)) Σ e^(−2ik/s)/k² to 2 million terms
matches π²/(12s²) − π/(2s³) + i(log 2 − 1 − log s)/s³ to 4 decimals in s³·Im. Its imaginary part contains the
paper's −i log s/s³ (p. 34). The asymptotic form is our own derivation.
