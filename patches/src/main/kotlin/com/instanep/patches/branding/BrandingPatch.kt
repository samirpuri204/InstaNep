package com.instanep.patches.branding

import app.morphe.patcher.patch.ResourcePatchContext
import app.morphe.patcher.patch.resourcePatch
import com.instanep.patches.shared.Constants.COMPATIBILITY_INSTAGRAM
import org.w3c.dom.Node
import java.io.File

/** The brand text replaced wherever the app shows its own name. */
private const val OLD_BRAND = "Instagram"

/** What it is replaced with. */
private const val NEW_BRAND = "InstaNep"

/** Appended after the first brand mention in every string. */
private const val BYLINE = "by Samir Puri"

/**
 * Text that must survive untouched: links, the service's @handle, and any
 * "Instagram.tld" domain. Everything between these spans is rebranded.
 */
private val PROTECTED = Regex("""https?://\S+|@instagram\w*|Instagram\.[A-Za-z]{2,}""")

/** The parent company's name, replaced with the developer's throughout. */
private val META_WORD = Regex("""\bMeta\b""")

/** What "Meta" becomes. */
private const val NEW_META = "Samir"

/**
 * Rebrands the app's user-visible strings in every table: each "Instagram"
 * becomes "InstaNep", and the first mention in a string also carries the
 * "by Samir Puri" byline, so the credit travels with the name wherever it shows.
 *
 * Only text nodes are touched, so strings that interleave markup (`<xliff:g>`,
 * CDATA, styled spans) keep their structure and their format arguments intact.
 * Anything pointing at the real service (a URL, a domain, an @handle) is left
 * alone: a broken link is worse than an old brand name in a legal blurb.
 */
@Suppress("unused")
val brandingPatch = resourcePatch(
    name = "InstaNep branding",
    description = "Rewrites the app's \"Instagram\" strings to \"InstaNep by Samir Puri\" " +
        "and \"Meta\" to \"Samir\" across every language table.",
    default = false,
) {
    compatibleWith(COMPATIBILITY_INSTAGRAM)

    execute {
        var tables = 0
        var strings = 0

        for (path in resourceTables()) {
            runCatching {
                document(path).use { document ->
                    val children = document.documentElement.childNodes
                    for (i in 0 until children.length) {
                        val element = children.item(i)
                        if (element.nodeType != Node.ELEMENT_NODE) continue

                        // No tag filter: a plural is <plurals><item>, an array is
                        // <string-array><item>, and both nest a level deeper than a
                        // plain <string>. Rebranding walks text nodes, so any
                        // element shape is safe to hand it.
                        if (rebrandElement(element)) strings++
                    }
                }
                tables++
            }.onFailure {
                // A table that is present in the listing but not decodable is
                // skipped rather than failing the whole patch: partial branding is
                // recoverable, an aborted patch run is not.
                println("InstaNep branding: skipped $path (${it.message})")
            }
        }

        println("InstaNep branding: rewrote $strings strings across $tables tables")
    }
}

/**
 * Every table that can carry user-visible copy: plain strings, plurals (the
 * "one"/"other" forms, which a strings.xml-only sweep leaves behind) and string
 * arrays. Discovered from disk rather than hardcoded, so a build with more
 * translations is covered as well.
 */
private fun ResourcePatchContext.resourceTables(): List<String> {
    val names = listOf("strings.xml", "plurals.xml", "arrays.xml")
    val tables = mutableListOf<String>()

    runCatching {
        val resDir = get("res/values/strings.xml", false).parentFile?.parentFile ?: return@runCatching
        resDir.listFiles()
            ?.filter { it.isDirectory && it.name.startsWith("values") }
            ?.sortedBy { it.name }
            ?.forEach { dir ->
                names.forEach { name ->
                    if (File(dir, name).exists()) tables.add("res/${dir.name}/$name")
                }
            }
    }

    return tables.ifEmpty { listOf("res/values/strings.xml") }
}

/**
 * Rewrites the brand inside one string element.
 *
 * @return true when the element was changed.
 */
private fun rebrandElement(element: Node): Boolean {
    var bylinePlaced = false
    var changed = false

    fun walk(node: Node) {
        when (node.nodeType) {
            Node.TEXT_NODE, Node.CDATA_SECTION_NODE -> {
                val value = node.nodeValue ?: return
                // No early "does it mention the brand" check: a string can name the
                // company without naming the app ("Meta Pay"), and skipping those
                // silently left them unrenamed.
                val (rebranded, placedHere) = rebrand(value, bylinePlaced)
                if (rebranded == value) return
                node.nodeValue = rebranded
                bylinePlaced = bylinePlaced || placedHere
                changed = true
            }

            else -> {
                var child = node.firstChild
                while (child != null) {
                    walk(child)
                    child = child.nextSibling
                }
            }
        }
    }

    walk(element)
    return changed
}

/**
 * The substitution itself. The byline rides on the first brand mention only, so
 * a string that names the app twice reads "InstaNep by Samir Puri … InstaNep"
 * rather than repeating the credit.
 *
 * @return the rewritten text, and whether this call placed the byline.
 */
private fun rebrand(value: String, bylineAlreadyPlaced: Boolean): Pair<String, Boolean> {
    if (!value.contains(OLD_BRAND) && !META_WORD.containsMatchIn(value)) return value to false

    val out = StringBuilder(value.length)
    var last = 0
    var placed = bylineAlreadyPlaced
    var changed = false

    for (match in PROTECTED.findAll(value)) {
        val chunk = value.substring(last, match.range.first)
        val rewritten = rebrandChunk(chunk, placed)
        out.append(rewritten)
        if (rewritten != chunk) changed = true
        if (rewritten != chunk && !placed) placed = true
        // The link/handle/domain is copied verbatim: a dead link is worse than
        // an old brand word in a legal blurb.
        out.append(match.value)
        last = match.range.last + 1
    }

    val tail = value.substring(last)
    val rewrittenTail = rebrandChunk(tail, placed)
    out.append(rewrittenTail)
    if (rewrittenTail != tail) changed = true

    return (if (changed) out.toString() else value) to placed
}

/** Rewrites one stretch of plain text, adding the byline if it is still owed. */
private fun rebrandChunk(chunk: String, bylinePlaced: Boolean): String {
    // The company rename runs first and independently: it never carries a byline.
    val withMeta = META_WORD.replace(chunk, NEW_META)
    if (!withMeta.contains(OLD_BRAND)) return withMeta
    return if (bylinePlaced) {
        withMeta.replace(OLD_BRAND, NEW_BRAND)
    } else {
        withMeta.replaceFirst(OLD_BRAND, "$NEW_BRAND $BYLINE")
    }
}
