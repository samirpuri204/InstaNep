package com.instanep.patches.branding

import app.morphe.patcher.extensions.InstructionExtensions.replaceInstruction
import app.morphe.patcher.patch.BytecodePatchContext
import app.morphe.patcher.patch.bytecodePatch
import app.morphe.util.findMutableMethodOf
import app.morphe.util.getReference
import com.android.tools.smali.dexlib2.Opcode
import com.android.tools.smali.dexlib2.builder.instruction.BuilderInstruction21c
import com.android.tools.smali.dexlib2.iface.instruction.OneRegisterInstruction
import com.android.tools.smali.dexlib2.iface.reference.StringReference
import com.android.tools.smali.dexlib2.immutable.reference.ImmutableStringReference
import com.instanep.patches.shared.Constants.COMPATIBILITY_INSTAGRAM

/**
 * A large part of Instagram's UI never touches a string resource: labels such as
 * "Meta Account" or "Meta AI support assistant" are literals compiled into the
 * code. Renaming those means rewriting the `const-string` instruction that loads
 * them, which this patch does across every class carrying string literals.
 *
 * The rewrite rules match the resource patch, so together they leave no
 * user-visible occurrence of the old names:
 *   Instagram -> InstaNep,  Meta -> Samir
 *
 * Whole words only, so identifiers such as `InstagramDirect` and package ids
 * stay intact, and URLs are skipped so links keep working.
 */
@Suppress("unused")
val dexBrandingPatch = bytecodePatch(
    name = "InstaNep code strings",
    description = "Rewrites \"Instagram\" and \"Meta\" literals compiled into the app's code, " +
        "which string resources do not cover.",
    default = false,
) {
    compatibleWith(COMPATIBILITY_INSTAGRAM)

    execute {
        val rewritten = rewriteStringLiterals { rebrandLiteral(it) }
        println("InstaNep code strings: rewrote $rewritten literals")
    }
}

/**
 * Applies [transform] to every string literal loaded by `const-string`, the same
 * way the clone patch rewrites package references: iterate the immutable class,
 * then edit through its mutable proxy.
 *
 * @return how many instructions were rewritten.
 */
context(patchContext: BytecodePatchContext)
private fun rewriteStringLiterals(transform: (str: String) -> String?): Int {
    var rewritten = 0

    patchContext.getAllClassesWithStrings().forEach { classDef ->
        val mutableClass by lazy { patchContext.mutableClassDefBy(classDef) }

        classDef.methods.forEach { method ->
            val mutableMethod by lazy { mutableClass.findMutableMethodOf(method) }

            method.implementation?.instructions?.forEachIndexed { index, instruction ->
                val string = instruction.getReference<StringReference>()?.string
                    ?: return@forEachIndexed
                val replacement = transform(string) ?: return@forEachIndexed

                mutableMethod.replaceInstruction(
                    index,
                    BuilderInstruction21c(
                        Opcode.CONST_STRING,
                        (instruction as OneRegisterInstruction).registerA,
                        ImmutableStringReference(replacement),
                    ),
                )
                rewritten++
            }
        }
    }

    return rewritten
}

/** The brand words, matched as whole words so identifiers survive. */
private val INSTAGRAM_WORD = Regex("""\bInstagram\b""")
private val META_WORD_IN_CODE = Regex("""\bMeta\b""")

/**
 * @return the rewritten literal, or null when it needs no change.
 */
private fun rebrandLiteral(value: String): String? {
    if (value.length < 4) return null
    if (value.contains("http") || value.contains("content://")) return null
    if (!INSTAGRAM_WORD.containsMatchIn(value) && !META_WORD_IN_CODE.containsMatchIn(value)) {
        return null
    }

    val rewritten = META_WORD_IN_CODE.replace(
        INSTAGRAM_WORD.replace(value, "InstaNep"),
        "Samir",
    )
    return if (rewritten == value) null else rewritten
}
