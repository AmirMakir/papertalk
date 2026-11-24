# Facts for the video "VP ≠ VNP" (collected 24 Nov 2026)

Everything said or shown comes from the two primary sources below, read directly. News sites were used only to find them.

## S1. The repository folder
https://github.com/anthropics/formal-math/tree/main/vp-vnp (commit of 2026-11-23T20:04:44Z, "vp-vnp: VP != VNP, paper and Lean proof")

README, verbatim:
- "For every field, circuits for the Hamiltonian cycle polynomial, and for the permanent outside characteristic 2, need more than m^(c (log m)^(1/3)) gates for all large m. The same holds for approximating circuits. So VP is a proper subset of VNP, and VNP is not contained in the closure of VP. This does not settle P vs NP."
- "The result was discovered by an internal research Claude model. This folder holds the paper and its Lean 4 formalization. Both were written by AI models, and no human mathematician has checked the proof."
- "Lean checks the proofs, but no machine checks that this file says what is claimed."
- "Comparator compares the statements with Challenge.lean and re-checks the proofs with a second, independently written kernel, nanoda."
Counted in the repository tree on 24 Nov 2026: 324 files ending in .lean in the folder (333 files in all).

## S2. The paper
paper.pdf in that folder: "VP ≠ VNP over every field", by Claude (Anthropic), 70 pages.

- Abstract: "We prove that every arithmetic circuit that computes the permanent of an m × m matrix over the reals has more than m^(c (log m)^(1/3)) gates, for some constant c > 0 and all sufficiently large m. … Hence VP ≠ VNP over every field. This is the algebraic analogue of the conjecture P ≠ NP, but it does not settle that conjecture. Algebraic circuits must work for all inputs in the field and its extensions – not just 0 and 1 – thus our superpolynomial bound does not apply to Boolean circuits. The result was discovered by an internal research Claude model and has been formalized in Lean."
- Section 1: "Valiant [Val79, Val82] conjectured that they cannot." (1979 to 2026 = 47 years)
- Section 1: "Our lower bound is quasipolynomial, whereas the best upper bounds are exponential – i.e. of the form 2^O(m) [Rys63, Gly10, Cur26]. Thus there is still plenty of room to tighten the bounds."
- Section 1.2: "The determinant of an m × m matrix can be computed with a number of additions and multiplications that is polynomial in m [Ber84]. Valiant's conjecture says that this is not so for the permanent, which differs from the determinant only in the signs of its terms."
- Section 1.2: "To our knowledge, the best previous lower bound for an explicit polynomial of degree d in n variables is the bound Ω(n log d) of Strassen and of Baur and Strassen [Str73, BS83]. In particular, no lower bound of larger order than m² log m was known for PERM_m, which has m² variables and degree m."
- Section 1.3: "An arithmetic circuit … is a finite list of polynomials …, each of which is a variable, a constant …, or the sum or the product of two earlier entries of the list".
- Section 1.3: "The results of this paper therefore say nothing about whether NP-complete problems have fast algorithms."
- Section 2.1: "The proof consists of two cases, the contracting case and the flat case"; Theorem 2.2: "Over every field k at least one of the two hypotheses … holds"; "We do not know which of the two hypotheses holds, even over R, nor do we show that the two are mutually exclusive."
- Section 2.2: "Ranks become distances (lem_hubs)"; "these metrics always have nonpositive curvature"; "In the flat case, Euclidean metrics are available and (2.4) gives the bound directly".
- Section 2.4: "In Step 5 a small circuit for the permanent would speed up the sum over the runs of every short piece, hence all such computations, and a diagonal argument refutes this."; "Applied to itself, P has a value V with V = 1 + V, which is impossible in a nonzero ring (thm_noacc)." Appendix K is titled "Small circuits would speed up every computation".
- Section 3: "The proofs in this paper were found and written by AI. No human mathematician has checked the proofs. They have been formalized and verified in Lean 4".
- Appendix Q.1: "Comparator accepted them against Challenge.lean, rechecking the proofs with Lean's kernel and with the independently written checker nanoda."; "Whether the statements say what is meant was judged only by AI readers. No human mathematician has checked the development, the statement file or the proofs."
- Theorem 1.1 and the lines after it: the bound holds for m ≥ m0, with no value given for m0 or c; "We do not claim that the exponent 1/3 is optimal."

## Ours, not from the sources
- 3! = 6 and 20! = 2,432,902,008,176,640,000 (the number of products in the two recipes): arithmetic.
- The 3 × 3 formulas with their signs: computed in build.py from the six permutations.
- The charts are schematic and say so on screen: the constant c is not known, so where the new floor overtakes a given power is not known either. "Determinant: a power of m" is drawn as m^4, "permanent, best known" as m·2^m; the paper gives only "polynomial" and "2^O(m)".
- "Leslie" as Valiant's first name: general knowledge; the paper prints only the surname.
