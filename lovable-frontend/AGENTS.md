<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Host the supplied classic query script at public/static/app.js and invoke its original global functions from the React workspace; this preserves existing API contracts and data handling without reimplementing the user's backend.
- Define workspace visuals and both themes in src/styles.css and expose control variants through Button; this keeps branding and theme changes consistent.
