/** QR code drawn by the server, with the TCU logo in the centre. */
export default function QrCode({ svg }: { svg: string }) {
    return (
        <div className="relative size-48 bg-white [&_svg]:size-full">
            <div dangerouslySetInnerHTML={{ __html: svg }} />
            <img
                src="/tculogo.png"
                alt=""
                className="absolute inset-0 m-auto size-9 rounded-full bg-white p-0.5"
            />
        </div>
    );
}
